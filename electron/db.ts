const fs = require('fs')
const path = require('path')
const { app } = require('electron')

const DB_PATH = path.join(app.getPath('userData'), 'wordreview.json')

interface WordRow {
  id: number
  word: string
  meaning: string
  example: string
  examples: string[]
  note: string
  wordbook_id: number | null
  created_at: number
  interval: number
  repetitions: number
  ef: number
  next_review: number | null
  last_review: number | null
  review_count: number
  mistake_count: number
  familiarity: number
  status: string
}

interface Word {
  id: number
  word: string
  meaning: string
  example: string
  examples: string[]
  note: string
  wordbookId: number | null
  wordbookName?: string
  createdAt: number
  interval: number
  repetitions: number
  ef: number
  nextReview: number | null
  lastReview: number | null
  reviewCount: number
  mistakeCount: number
  familiarity: number
  status: string
}

interface WordbookRow {
  id: number
  name: string
  description: string
  created_at: number
}

interface Wordbook {
  id: number
  name: string
  description: string
  createdAt: number
  wordCount: number
}

interface ReviewLogRow {
  id: number
  word_id: number
  rating: number
  reviewed_at: number
  time_spent: number
}

interface ReviewLog {
  id: number
  wordId: number
  rating: number
  reviewedAt: number
  timeSpent: number
}

interface DailyCheckRow {
  id: number
  date: string
  reviewedCount: number
  newMastered: number
  streak_at_day: number
}

interface DictConfigRow {
  id: number
  name: string
  mdxPath: string
  mddFiles: string[]
  enabled: boolean
  order: number
}

interface DictionaryRow {
  id: number
  word: string
  phonetic: string
  pos: string
  meaning: string
  example: string
  examples: string[]
}

interface DictEntry {
  id: number
  word: string
  phonetic: string
  pos: string
  meaning: string
  example: string
  examples: string[]
  definitions?: { num: number; english: string; chinese?: string; usage?: string }[]
  tags?: string[]
  html?: string
  source?: string
}

interface ImportWord {
  word: string
  meaning?: string
  example?: string
  examples?: string[]
  note?: string
}

interface AppSettings {
  dailyLimit: number
  reminderTime: string
  reminderEnabled: boolean
}

interface Database {
  words: WordRow[]
  wordbooks: WordbookRow[]
  reviewLogs: ReviewLogRow[]
  settings: { key: string; value: string }[]
  dictionary: DictionaryRow[]
  dictConfigs: DictConfigRow[]
  dailyChecks: DailyCheckRow[]
}

let db: Database = {
  words: [],
  wordbooks: [],
  reviewLogs: [],
  settings: [],
  dictionary: [],
  dictConfigs: [],
  dailyChecks: [],
}

let nextIds: Record<string, number> = {}

function loadDb(): void {
  try {
    console.log('[DB] Loading database from:', DB_PATH)
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf-8')
      const parsed = JSON.parse(data)
      console.log('[DB] Parsed data keys:', Object.keys(parsed))
      db = parsed.db || parsed
      nextIds = parsed.nextIds || {}
      console.log('[DB] Loaded words count:', db.words?.length || 0)
      console.log('[DB] Loaded wordbooks count:', db.wordbooks?.length || 0)
      console.log('[DB] Loaded reviewLogs count:', db.reviewLogs?.length || 0)
    } else {
      console.log('[DB] Database file does not exist, creating new')
    }
  } catch (e) {
    console.error('[DB] Failed to load database:', e)
  }
}

function saveDb(): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify({ db, nextIds }, null, 2))
  } catch (e) {
    console.error('Failed to save database:', e)
  }
}

function nextId(table: string): number {
  if (!nextIds[table]) nextIds[table] = 1
  return nextIds[table]++
}

// Track MDX/MDD instances
const mdictInstances = new Map<number, any>()
const mdictDirs = new Map<number, string>()
const mdictMddInstances = new Map<number, any[]>()
const dictAudioIndices = new Map<number, Map<string, string>>()
const dictMddIndices = new Map<number, string[]>()

// Helper function for timestamp
function nowSec(): number {
  return Math.floor(Date.now() / 1000)
}

export function initDatabase(): void {
  loadDb()

  // Ensure wordbook
  if (db.wordbooks.length === 0) {
    db.wordbooks.push({
      id: nextId('wordbooks'),
      name: '默认词书',
      description: '',
      created_at: nowSec(),
    })
  }

  // Ensure review logs table
  if (!db.reviewLogs) db.reviewLogs = []

  // Ensure settings table
  if (!db.settings) db.settings = []

  // Ensure dictionary table
  if (!db.dictionary) db.dictionary = []

  // Ensure dictConfigs table
  if (!db.dictConfigs) db.dictConfigs = []

  // Ensure dailyChecks table
  if (!db.dailyChecks) db.dailyChecks = []

  // Ensure review settings
  if (!db.settings.find((s: any) => s.key === 'dailyLimit')) {
    db.settings.push({ key: 'dailyLimit', value: '20' })
  }

  // Ensure habit tracking settings
  const habitKeys = ['habit_streak', 'habit_last_date', 'habit_completed_today', 'habit_dates']
  for (const k of habitKeys) {
    if (!db.settings.find((s: any) => s.key === k)) {
      if (k === 'habit_completed_today') db.settings.push({ key: k, value: 'false' })
      else if (k === 'habit_dates') db.settings.push({ key: k, value: '[]' })
      else db.settings.push({ key: k, value: '0' })
    }
  }

  // Ensure default settings
  const defaults: Record<string, string> = {
    dailyLimit: '20',
    reminderTime: '20:00',
    reminderEnabled: 'false',
  }
  for (const [k, v] of Object.entries(defaults)) {
    if (!db.settings.find((s: any) => s.key === k)) {
      db.settings.push({ key: k, value: v })
    }
  }



  // Migrate old dictionary settings to new multi-dict config on first run
  if (db.dictConfigs.length === 0) {
    migrateOldDictSettings()
  }

  // Load all enabled dictionaries
  for (const config of db.dictConfigs.filter((c: any) => c.enabled).sort((a: any, b: any) => a.order - b.order)) {
    if (fs.existsSync(config.mdxPath)) {
      try {
        loadDictConfig(config)
      } catch (e: any) {
        console.error('Failed to load dict config:', config.name, e)
      }
    } else {
      console.warn('Dictionary file not found:', config.mdxPath)
    }
  }

  saveDb()
}

function migrateOldDictSettings() {
  const autoLibPath = 'F:\\精装牛津十'
  if (fs.existsSync(autoLibPath)) {
    const scanResult = scanDirForMdx(autoLibPath)
    if (scanResult.mdxFiles.length > 0) {
      for (const mdxPath of scanResult.mdxFiles) {
        try { addDictionary(mdxPath, scanResult.mddFiles, scanResult.audioFiles) } catch (e: any) { console.error(e) }
      }
      if (db.dictConfigs.length > 0) return
    }
  }

  const savedLibPath = db.settings.find((s: any) => s.key === 'dict_library_path')?.value
  if (savedLibPath && fs.existsSync(savedLibPath)) {
    const scanResult = scanDirForMdx(savedLibPath)
    for (const mdxPath of scanResult.mdxFiles) {
      try { addDictionary(mdxPath, scanResult.mddFiles, scanResult.audioFiles) } catch (e: any) { console.error(e) }
    }
    if (db.dictConfigs.length > 0) return
  }

  const savedMdxPath = db.settings.find((s: any) => s.key === 'dict_mdx_path')?.value
  if (savedMdxPath && fs.existsSync(savedMdxPath)) {
    try { addDictionary(savedMdxPath) } catch (e: any) { console.error(e) }
    if (db.dictConfigs.length > 0) return
  }

  const bundledPaths = [
    path.join(__dirname, '../../assets/dictionary/oaldpe.mdx'),
    path.join(__dirname, '../assets/dictionary/oaldpe.mdx'),
    path.join(process.resourcesPath, 'assets/dictionary/oaldpe.mdx'),
  ]
  for (const p of bundledPaths) {
    if (fs.existsSync(p)) {
      try { addDictionary(p) } catch (e: any) { console.error(e) }
      break
    }
  }
}



// ------------------------------------------------------------------
// Mappers
// ------------------------------------------------------------------
function mapWordbook(r: WordbookRow): Wordbook {
  const count = db.words.filter((w: any) => w.wordbook_id === r.id).length
  return { id: r.id, name: r.name, description: r.description || '', createdAt: r.created_at * 1000, wordCount: count }
}

function mapWord(r: WordRow): Word {
  const wb = db.wordbooks.find((b: any) => b.id === r.wordbook_id)
  return {
    id: r.id, word: r.word, meaning: r.meaning || '', example: r.example || '', examples: r.examples, note: r.note || '',
    wordbookId: r.wordbook_id, wordbookName: wb ? wb.name : undefined,
    interval: r.interval, repetitions: r.repetitions, ef: r.ef,
    nextReview: r.next_review, lastReview: r.last_review,
    reviewCount: r.review_count, mistakeCount: r.mistake_count,
    familiarity: r.familiarity, status: r.status,
    createdAt: r.created_at * 1000,
  }
}

function mapReviewLog(r: ReviewLogRow): ReviewLog {
  return { id: r.id, wordId: r.word_id, rating: r.rating, reviewedAt: r.reviewed_at * 1000, timeSpent: r.time_spent }
}

// ------------------------------------------------------------------
// Wordbooks
// ------------------------------------------------------------------
export function getWordbooks(): Wordbook[] {
  return db.wordbooks.map(mapWordbook)
}

export function createWordbook(name: string, description?: string): Wordbook {
  const row: WordbookRow = {
    id: nextId('wordbooks'),
    name,
    description: description || '',
    created_at: nowSec(),
  }
  db.wordbooks.push(row)
  saveDb()
  return mapWordbook(row)
}

export function updateWordbook(id: number, name: string, description?: string): Wordbook {
  const row = db.wordbooks.find((b: any) => b.id === id)
  if (!row) throw new Error('Wordbook not found')
  row.name = name
  if (description !== undefined) row.description = description
  saveDb()
  return mapWordbook(row)
}

export function deleteWordbook(id: number): boolean {
  if (db.wordbooks.length <= 1) return false
  const idx = db.wordbooks.findIndex((b: any) => b.id === id)
  if (idx === -1) return false
  const wid = db.wordbooks[idx].id
  db.words = db.words.map((w: any) => {
    if (w.wordbook_id === wid) {
      return { ...w, wordbook_id: db.wordbooks[0].id }
    }
    return w
  })
  db.wordbooks.splice(idx, 1)
  saveDb()
  return true
}

// ------------------------------------------------------------------
// Words
// ------------------------------------------------------------------
export function getWords(filters?: { wordbookId?: number; limit?: number; sort?: string }): Word[] {
  let words = db.words
  
  // Handle both old-style number parameter and new-style object parameter
  if (typeof filters === 'number') {
    words = words.filter((w: any) => w.wordbook_id === filters)
  } else if (filters && typeof filters === 'object') {
    if (filters.wordbookId !== undefined) {
      words = words.filter((w: any) => w.wordbook_id === filters.wordbookId)
    }
    
    // Handle sorting
    if (filters.sort === 'created_at') {
      words = [...words].sort((a: any, b: any) => b.created_at - a.created_at)
    }
    
    // Handle limit
    if (filters.limit !== undefined && filters.limit > 0) {
      words = words.slice(0, filters.limit)
    }
  }
  
  return words.map(mapWord)
}

export function getWord(id: number): Word | null {
  const row = db.words.find((w: any) => w.id === id)
  return row ? mapWord(row) : null
}

export function addWord(data: ImportWord, wordbookId?: number): Word {
  const wbId = wordbookId ?? db.wordbooks[0]?.id ?? null
  const now = nowSec()
  const row: WordRow = {
    id: nextId('words'),
    word: data.word,
    meaning: data.meaning || '',
    example: data.example || '',
    examples: data.examples || [],
    note: data.note || '',
    wordbook_id: wbId,
    created_at: now,
    interval: 0, repetitions: 0, ef: 2.5,
    next_review: null, last_review: null,
    review_count: 0, mistake_count: 0,
    familiarity: 0, status: 'learning',
  }
  db.words.push(row)
  saveDb()
  return mapWord(row)
}

export function updateWord(id: number, data: Partial<Word>): Word {
  const row = db.words.find((w: any) => w.id === id)
  if (!row) throw new Error('Word not found')
  if (data.word !== undefined) row.word = data.word
  if (data.meaning !== undefined) row.meaning = data.meaning
  if (data.example !== undefined) row.example = data.example
  if (data.examples !== undefined) row.examples = data.examples
  if (data.note !== undefined) row.note = data.note
  if (data.wordbookId !== undefined) row.wordbook_id = data.wordbookId
  saveDb()
  return mapWord(row)
}

export function deleteWord(id: number): boolean {
  const idx = db.words.findIndex((w: any) => w.id === id)
  if (idx === -1) return false
  db.words.splice(idx, 1)
  db.reviewLogs = db.reviewLogs.filter((l: any) => l.word_id !== id)
  saveDb()
  return true
}

export function importWords(words: ImportWord[], wordbookId?: number): { imported: number; skipped: number } {
  let imported = 0, skipped = 0
  let targetWbId = wordbookId || null
  if (targetWbId === null && db.wordbooks.length > 0) {
    targetWbId = db.wordbooks[0].id
  }
  for (const w of words) {
    const exists = db.words.find((x: any) => x.word.toLowerCase() === w.word.toLowerCase())
    if (exists) { skipped++; continue }

    let meaning = w.meaning || ''
    let example = w.example || ''
    let examples = w.examples

    // Auto-fill from dictionary if meaning or example is empty
    if (!meaning || !example) {
      const dictEntries = searchDictionary(w.word)
      if (dictEntries && dictEntries.length > 0) {
        const entry = dictEntries[0]
        if (!meaning && entry.meaning) meaning = entry.meaning
        if (!example && entry.example) example = entry.example
        if (!examples && entry.examples) examples = entry.examples
      }
    }

    db.words.push({
      id: nextId('words'),
      word: w.word,
      meaning,
      example,
      examples,
      note: w.note || '',
      wordbook_id: targetWbId,
      created_at: nowSec(),
      interval: 0, repetitions: 0, ef: 2.5,
      next_review: null, last_review: null,
      review_count: 0, mistake_count: 0,
      familiarity: 0, status: 'learning',
    })
    imported++
  }
  saveDb()
  return { imported, skipped }
}

// ------------------------------------------------------------------
// Review Engine
// ------------------------------------------------------------------
export function getDueWords(limit: number = 50): Word[] {
  const now = Date.now()
  const rows = db.words
    .filter((w: any) => w.next_review === null || w.next_review <= now)
    .sort((a: any, b: any) => (a.next_review || 0) - (b.next_review || 0))
    .slice(0, limit)
  return rows.map(mapWord)
}

export function submitReview(wordId: number, rating: 1 | 2 | 3 | 4): { nextReview: number; interval: number; familiarity: number } {
  const row = db.words.find((w: any) => w.id === wordId)
  if (!row) throw new Error('Word not found')

  const oldInterval = row.interval
  const oldEf = row.ef
  const now = Date.now()

  // Update EF
  row.ef = Math.max(1.3, row.ef + (0.1 - (4 - rating) * (0.08 + (4 - rating) * 0.02)))

  // Update familiarity based on rating
  const familiarityGain = rating >= 3 ? 10 : rating === 2 ? 5 : -5
  row.familiarity = Math.max(0, Math.min(100, (row.familiarity || 0) + familiarityGain))

  // Update status
  if (rating >= 3) {
    row.status = 'mastered'
  } else {
    row.status = 'learning'
  }

  // Calculate interval
  if (rating < 2) {
    row.interval = 0
    row.repetitions = 0
  } else {
    if (row.repetitions === 0) {
      row.interval = 1
    } else if (row.repetitions === 1) {
      row.interval = 3
    } else {
      row.interval = Math.round(oldInterval * row.ef)
    }
    row.repetitions++
  }

  // Update review data
  row.next_review = now + row.interval * 24 * 60 * 60 * 1000
  row.last_review = now
  row.review_count = (row.review_count || 0) + 1

  if (rating === 1) {
    row.mistake_count = (row.mistake_count || 0) + 1
  }

  // Add review log
  db.reviewLogs.push({
    id: nextId('reviewLogs'),
    word_id: wordId,
    rating,
    reviewed_at: Math.floor(now / 1000),
    time_spent: 0,
  })

  saveDb()
  return { nextReview: row.next_review, interval: row.interval, familiarity: row.familiarity }
}

export function getReviewLogs(wordId: number): ReviewLog[] {
  return db.reviewLogs
    .filter((l: any) => l.word_id === wordId)
    .sort((a: any, b: any) => b.reviewed_at - a.reviewed_at)
    .map(mapReviewLog)
}

// Calculate streak from daily checks
function calculateStreak(): number {
  if (!db.dailyChecks || db.dailyChecks.length === 0) return 0
  
  // Sort by date descending
  const sortedChecks = [...db.dailyChecks].sort((a: any, b: any) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  // Check if checked in today or yesterday
  const lastCheck = sortedChecks[0]
  const lastCheckDate = new Date(lastCheck.date)
  lastCheckDate.setHours(0, 0, 0, 0)
  
  const diffDays = Math.floor((today.getTime() - lastCheckDate.getTime()) / (1000 * 60 * 60 * 24))
  
  // If last check was more than 1 day ago, streak is broken
  if (diffDays > 1) return 0
  
  // Return the streak from the last check
  return lastCheck.streak_at_day || 0
}

export function getTodayStats(): { reviewed: number; correct: number; streak: number } {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todaySec = Math.floor(today.getTime() / 1000)

  const todayLogs = db.reviewLogs.filter((l: any) => l.reviewed_at >= todaySec)
  const reviewed = todayLogs.length
  const correct = todayLogs.filter((l: any) => l.rating >= 3).length

  // Calculate streak from daily checks
  const streak = calculateStreak()

  return { reviewed, correct, streak }
}

// ------------------------------------------------------------------
// Settings
// ------------------------------------------------------------------
export function getSettings(): AppSettings {
  const s = db.settings.reduce((acc: any, item: any) => {
    acc[item.key] = item.value
    return acc
  }, {} as any)

  return {
    dailyLimit: parseInt(s.dailyLimit) || 20,
    reminderTime: s.reminderTime || '20:00',
    reminderEnabled: s.reminderEnabled === 'true',
  }
}

export function updateSettings(data: Partial<AppSettings>): AppSettings {
  for (const [key, val] of Object.entries(data)) {
    const strVal = String(val)
    const idx = db.settings.findIndex((s: any) => s.key === key)
    if (idx >= 0) db.settings[idx].value = strVal
    else db.settings.push({ key, value: strVal })
  }
  saveDb()
  return getSettings()
}

// ------------------------------------------------------------------
// Dictionary
// ------------------------------------------------------------------
export function searchDictionary(word: string): DictEntry[] | null {
  const results: DictEntry[] = []
  const w = word.toLowerCase()

  // 1. Exact match from JSON dictionary
  const exact = db.dictionary.find((d: any) => d.word.toLowerCase() === w)
  if (exact) {
    const defs = exact.meaning ? [{ english: exact.meaning, chinese: '' }] : []
    results.push({ id: exact.id, word: exact.word, phonetic: exact.phonetic || '', pos: exact.pos || '', meaning: toSimplifiedChinese(exact.meaning), example: toSimplifiedChinese(exact.example), examples: exact.examples?.map(toSimplifiedChinese)?.slice(0, 5), definitions: defs })
  }

  // 2. Prefix matches from JSON dictionary
  const prefix = db.dictionary.filter((d: any) => d.word.toLowerCase().startsWith(w) && d.word.toLowerCase() !== w).slice(0, 4)
  results.push(...prefix.map((r: any) => {
    const defs = r.meaning ? [{ english: r.meaning, chinese: '' }] : []
    return { id: r.id, word: r.word, phonetic: r.phonetic || '', pos: r.pos || '', meaning: toSimplifiedChinese(r.meaning), example: toSimplifiedChinese(r.example), examples: r.examples?.map(toSimplifiedChinese)?.slice(0, 5), definitions: defs }
  }))

  // 3. MDict lookup across all enabled dictionaries
  const configs = db.dictConfigs.filter((c: any) => c.enabled).sort((a: any, b: any) => a.order - b.order)
  for (const config of configs) {
    const instance = mdictInstances.get(config.id)
    if (!instance) continue
    try {
      const entry = instance.lookup(word)
      if (entry && entry.definition) {
        const { meaning, example, examples, definitions, pos, phonetic, tags } = extractFromHtml(entry.definition)
        const dir = mdictDirs.get(config.id)
        const rawHtml = dir ? prepareDictHtmlWithDir(entry.definition, dir) : entry.definition
        const html = htmlToSimplifiedChinese(rawHtml)
        results.push({ id: -config.id, word: entry.keyText || word, phonetic, pos, meaning, example, examples, html, definitions, tags, source: config.name })
      }
    } catch (e) {
      // ignore lookup errors for this dictionary
    }
  }

  return results.length > 0 ? results : null
}

export function importDictionary(filePath: string): { success: boolean; imported: number; config?: DictConfigRow; error?: string } {
  const ext = path.extname(filePath).toLowerCase()

  // MDX / MDict format
  if (ext === '.mdx') {
    try {
      const config = addDictionary(filePath)
      return { success: true, imported: 1, config }
    } catch (e: any) {
      console.error('Failed to load MDict:', e)
      return { success: false, imported: 0, error: e.message }
    }
  }

  // JSON format
  if (ext === '.json') {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
      if (!Array.isArray(data)) return { success: false, imported: 0 }
      let count = 0
      for (const item of data) {
        if (item && item.word) {
          db.dictionary.push({
            id: nextId('dictionary'),
            word: String(item.word),
            phonetic: item.phonetic || '',
            pos: item.pos || '',
            meaning: item.meaning || '',
            example: item.example || '',
            examples: item.examples,
          })
          count++
        }
      }
      saveDb()
      return { success: true, imported: count }
    } catch (e) {
      console.error('Failed to import JSON dictionary:', e)
      return { success: false, imported: 0 }
    }
  }

  // CSV format
  if (ext === '.csv') {
    try {
      const text = fs.readFileSync(filePath, 'utf-8')
      const lines = text.split('\n').filter((l: string) => l.trim())
      if (lines.length < 2) return { success: false, imported: 0 }
      const headers = lines[0].split(',').map((h: string) => h.trim().toLowerCase())
      const wordIdx = headers.indexOf('word')
      const meaningIdx = headers.indexOf('meaning')
      const exampleIdx = headers.indexOf('example')
      const phoneticIdx = headers.indexOf('phonetic')
      const posIdx = headers.indexOf('pos')
      if (wordIdx === -1) return { success: false, imported: 0 }

      let count = 0
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p: string) => p.trim())
        if (parts[wordIdx]) {
          db.dictionary.push({
            id: nextId('dictionary'),
            word: parts[wordIdx],
            phonetic: phoneticIdx >= 0 ? parts[phoneticIdx] || '' : '',
            pos: posIdx >= 0 ? parts[posIdx] || '' : '',
            meaning: meaningIdx >= 0 ? parts[meaningIdx] || '' : '',
            example: exampleIdx >= 0 ? parts[exampleIdx] || '' : '',
          })
          count++
        }
      }
      saveDb()
      return { success: true, imported: count }
    } catch (e) {
      console.error('Failed to import CSV dictionary:', e)
      return { success: false, imported: 0 }
    }
  }

  // SQL / other: fallback to original count-only parser
  try {
    const sql = fs.readFileSync(filePath, 'utf-8')
    const insertRegex = /INSERT\s+INTO\s+dictionary\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/gi
    let count = 0
    let match
    while ((match = insertRegex.exec(sql)) !== null) {
      count++
    }
    const multiRegex = /INSERT\s+INTO\s+dictionary\s*\([^)]+\)\s*VALUES\s+(.+?)(?:;|$)/gi
    while ((match = multiRegex.exec(sql)) !== null) {
      const valuesStr = match[1]
      const valueGroups = valuesStr.match(/\([^)]+\)/g)
      if (valueGroups) {
        count += valueGroups.length
      }
    }
    return { success: true, imported: count }
  } catch {
    return { success: false, imported: 0 }
  }
}

export function getDictionaryStatus(): { hasDict: boolean; entryCount: number; dictCount: number } {
  const enabledDicts = db.dictConfigs.filter((c: any) => c.enabled).length
  const jsonCount = db.dictionary.length
  const hasMdict = enabledDicts > 0
  return { hasDict: jsonCount > 0 || hasMdict, entryCount: jsonCount, dictCount: enabledDicts }
}

// ------------------------------------------------------------------
// Dictionary Library Functions (multi-dictionary)
// ------------------------------------------------------------------

export function scanDirForMdx(folderPath: string): { mdxFiles: string[]; mddFiles: string[]; audioFiles: Map<string, string> } {
  const mdxFiles: string[] = []
  const mddFiles: string[] = []
  const audioFiles = new Map<string, string>()

  function scanDir(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        scanDir(fullPath)
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (ext === '.mdx') {
          mdxFiles.push(fullPath)
        } else if (ext === '.mdd') {
          mddFiles.push(fullPath)
        } else if (['.mp3', '.wav', '.ogg', '.spx', '.m4a'].includes(ext)) {
          const word = path.basename(entry.name, ext).toLowerCase()
          audioFiles.set(word, fullPath)
        }
      }
    }
  }

  scanDir(folderPath)
  return { mdxFiles, mddFiles, audioFiles }
}

// Keep compatibility wrapper
export async function scanDictLibrary(folderPath: string): Promise<{ mdxFiles: string[]; mddFiles: string[]; audioFiles: Map<string, string>; mdxCount: number; audioCount: number }> {
  const result = scanDirForMdx(folderPath)
  return { ...result, mdxCount: result.mdxFiles.length, audioCount: result.audioFiles.size }
}

function findAssociatedMddFiles(mdxPath: string, allMddFiles?: string[]): string[] {
  const dir = path.dirname(mdxPath)
  const baseName = path.basename(mdxPath, '.mdx')
  const associated: string[] = []

  if (allMddFiles) {
    for (const mdd of allMddFiles) {
      const mddDir = path.dirname(mdd)
      const mddBaseName = path.basename(mdd, '.mdd').replace(/\.\d+$/, '')
      if (mddDir === dir && mddBaseName === baseName) {
        associated.push(mdd)
      }
    }
  } else {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true })
      for (const entry of entries) {
        if (entry.isFile()) {
          const entryExt = path.extname(entry.name).toLowerCase()
          const entryBase = path.basename(entry.name, '.mdd').replace(/\.\d+$/, '')
          if (entryExt === '.mdd' && entryBase === baseName) {
            associated.push(path.join(dir, entry.name))
          }
        }
      }
    } catch (e) {
      // Ignore
    }
  }
  return associated
}

function scanAudioFiles(dir: string): Map<string, string> {
  const audioFiles = new Map<string, string>()
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (['.mp3', '.wav', '.ogg', '.spx', '.m4a'].includes(ext)) {
          const word = path.basename(entry.name, ext).toLowerCase()
          audioFiles.set(word, path.join(dir, entry.name))
        }
      }
    }
  } catch (e) {
    // Ignore
  }
  return audioFiles
}

export function loadDictConfig(config: DictConfigRow): void {
  unloadDictConfig(config.id)
  try {
    const { MDX, MDD } = require('js-mdict')

    const mdxInstance = new MDX(config.mdxPath)
    mdictInstances.set(config.id, mdxInstance)

    const mddInstances: any[] = []
    for (const mddPath of config.mddFiles) {
      try {
        const mddInstance = new MDD(mddPath)
        mddInstances.push(mddInstance)
        console.log(`[Dict] Loaded MDD: ${mddPath} (${mddInstance.keywordList?.length || 0} keys)`)
      } catch (mddErr) {
        console.error(`[Dict] Failed to load MDD: ${mddPath}`, mddErr)
      }
    }
    mdictMddInstances.set(config.id, mddInstances)

    mdictDirs.set(config.id, path.dirname(config.mdxPath))

    const audioMap = scanAudioFiles(path.dirname(config.mdxPath))
    dictAudioIndices.set(config.id, audioMap)
    dictMddIndices.set(config.id, [...config.mddFiles])

    console.log(`[Dict] Loaded: ${config.name} (${config.mdxPath}), MDD count: ${mddInstances.length}`)
  } catch (e) {
    console.error('Failed to load MDX:', config.mdxPath, e)
    throw e
  }
}

export function unloadDictConfig(id: number): void {
  if (mdictInstances.has(id)) {
    mdictInstances.delete(id)
  }
  const mddList = mdictMddInstances.get(id)
  if (mddList) {
    for (const mdd of mddList) {
      try { mdd.close?.() } catch { /* ignore */ }
    }
    mdictMddInstances.delete(id)
  }
  mdictDirs.delete(id)
  dictAudioIndices.delete(id)
  dictMddIndices.delete(id)
}

export function addDictionary(
  mdxPath: string,
  sharedMddFiles?: string[],
  sharedAudioFiles?: Map<string, string>
): DictConfigRow {
  const name = path.basename(mdxPath, '.mdx')
  const mddFiles = findAssociatedMddFiles(mdxPath, sharedMddFiles)
  const order = db.dictConfigs.length

  const existing = db.dictConfigs.find((c: any) => c.mdxPath === mdxPath)
  if (existing) {
    // Update and reload if already exists
    existing.mddFiles = mddFiles
    loadDictConfig(existing)
    saveDb()
    return existing
  }

  const config: DictConfigRow = {
    id: nextId('dictConfigs'),
    name,
    mdxPath,
    mddFiles,
    enabled: true,
    order,
  }
  db.dictConfigs.push(config)
  loadDictConfig(config)

  // Use shared audio if provided, otherwise scanDirForMdx will scan in loadDictConfig
  if (sharedAudioFiles) {
    const dir = path.dirname(mdxPath)
    const localAudio = new Map<string, string>()
    for (const [w, p] of sharedAudioFiles) {
      if (path.dirname(p) === dir) localAudio.set(w, p)
    }
    dictAudioIndices.set(config.id, localAudio)
  }

  saveDb()
  return config
}

export function removeDictionary(id: number): void {
  unloadDictConfig(id)
  db.dictConfigs = db.dictConfigs.filter((c: any) => c.id !== id)
  // Reorder remaining
  db.dictConfigs.forEach((c: any, idx: number) => { c.order = idx })
  saveDb()
}

export function listDictionaries(): DictConfigRow[] {
  return [...db.dictConfigs].sort((a: any, b: any) => a.order - b.order)
}

export function toggleDictionary(id: number, enabled: boolean): void {
  const config = db.dictConfigs.find((c: any) => c.id === id)
  if (!config) return
  config.enabled = enabled
  if (enabled) {
    if (fs.existsSync(config.mdxPath)) {
      loadDictConfig(config)
    }
  } else {
    unloadDictConfig(id)
  }
  saveDb()
}

export function reorderDictionaries(orderedIds: number[]): void {
  orderedIds.forEach((id: number, idx: number) => {
    const config = db.dictConfigs.find((c: any) => c.id === id)
    if (config) config.order = idx
  })
  saveDb()
}

export async function loadDictLibrary(folderPath: string): Promise<void> {
  const scanResult = scanDirForMdx(folderPath)
  for (const mdxPath of scanResult.mdxFiles) {
    try {
      addDictionary(mdxPath, scanResult.mddFiles, scanResult.audioFiles)
    } catch (e) {
      console.error('Failed to add dictionary from library:', mdxPath, e)
    }
  }
}

export function getDictLibraryPath(): string | null {
  return db.settings.find((s: any) => s.key === 'dict_library_path')?.value || null
}

export function getDictLibraryInfo(): { mdxCount: number; mddCount: number; audioCount: number } {
  let mdxCount = 0
  let mddCount = 0
  let audioCount = 0
  for (const config of db.dictConfigs) {
    mdxCount++
    mddCount += config.mddFiles.length
    const audioMap = dictAudioIndices.get(config.id)
    if (audioMap) audioCount += audioMap.size
  }
  return { mdxCount, mddCount, audioCount }
}

export async function setDictLibraryPath(folderPath: string): Promise<void> {
  const idx = db.settings.findIndex((s: any) => s.key === 'dict_library_path')
  if (idx >= 0) db.settings[idx].value = folderPath
  else db.settings.push({ key: 'dict_library_path', value: folderPath })
  saveDb()
  await loadDictLibrary(folderPath)
}

export async function playWordAudio(word: string): Promise<{ success: boolean; audioPath?: string; audioData?: string; error?: string }> {
  const lowerWord = word.toLowerCase()
  console.log(`[Audio] === playWordAudio called for: "${lowerWord}" ===`)

  const configs = db.dictConfigs.filter((c: any) => c.enabled).sort((a: any, b: any) => a.order - b.order)

  // 1. 优先使用 OALD9 词典（如果启用），因为它有更多音频
  const oald9Config = configs.find((c: any) => c.name.toLowerCase().includes('oald9'))
  if (oald9Config) {
    const mddInstances = mdictMddInstances.get(oald9Config.id)
    if (mddInstances && mddInstances.length > 0) {
      console.log(`[Audio] Trying MDD in OALD9 for "${lowerWord}"...`)

      // 单词音频格式：\word__gb_1.mp3
      const possiblePaths = [
        `/${lowerWord}__gb_1.mp3`,
        `/${lowerWord}__us_1.mp3`,
        `/${lowerWord}__gb_2.mp3`,
        `/${lowerWord}__us_2.mp3`,
        `/${lowerWord}__uk_1.mp3`,
        `/${lowerWord}__uk_2.mp3`,
      ]

      for (const mdd of mddInstances) {
        for (const resourceKey of possiblePaths) {
          try {
            const result = mdd.locate(resourceKey)
            if (result && result.definition) {
              const audioBuffer = Buffer.from(result.definition, 'base64')
              if (audioBuffer.length > 0) {
                console.log(`[Audio] Found in OALD9 at ${resourceKey}, size: ${audioBuffer.length}`)
                const ext = path.extname(resourceKey).toLowerCase()
                const mimeType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : ext === '.spx' ? 'audio/speex' : 'audio/mpeg'
                const base64 = audioBuffer.toString('base64')
                return { success: true, audioData: `data:${mimeType};base64,${base64}` }
              }
            }
          } catch (e) {
            continue
          }
        }
      }
    }
  }

  // 2. Check standalone audio files across all dictionaries
  for (const config of configs) {
    const audioMap = dictAudioIndices.get(config.id)
    if (audioMap) {
      const audioPath = audioMap.get(lowerWord)
      if (audioPath) {
        try {
          const audioBuffer = fs.readFileSync(audioPath)
          const base64 = audioBuffer.toString('base64')
          const ext = path.extname(audioPath).toLowerCase()
          const mimeType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : ext === '.spx' ? 'audio/speex' : 'audio/mpeg'
          console.log(`[Audio] Found standalone audio in ${config.name}: ${audioPath}, size: ${audioBuffer.length}`)
          return { success: true, audioPath, audioData: `data:${mimeType};base64,${base64}` }
        } catch (e) {
          console.error(`[Audio] Failed to read standalone audio: ${audioPath}`, e)
        }
      }
    }
  }

  // 3. Try MDD extraction using MDD.locate() across all dictionaries
  for (const config of configs) {
    const mddInstances = mdictMddInstances.get(config.id)
    if (!mddInstances || mddInstances.length === 0) continue

    console.log(`[Audio] Trying MDD in ${config.name} for "${lowerWord}"...`)

    // 单词音频格式：\word__gb_1.mp3
    const possiblePaths = [
      `/${lowerWord}__gb_1.mp3`,
      `/${lowerWord}__us_1.mp3`,
      `/${lowerWord}__gb_2.mp3`,
      `/${lowerWord}__us_2.mp3`,
      `/${lowerWord}__uk_1.mp3`,
      `/${lowerWord}__uk_2.mp3`,
    ]

    for (const mdd of mddInstances) {
      for (const resourceKey of possiblePaths) {
        try {
          const result = mdd.locate(resourceKey)
          if (result && result.definition) {
            const audioBuffer = Buffer.from(result.definition, 'base64')
            if (audioBuffer.length > 0) {
              console.log(`[Audio] Found in MDD at ${resourceKey}, size: ${audioBuffer.length}`)
              const ext = path.extname(resourceKey).toLowerCase()
              const mimeType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : ext === '.spx' ? 'audio/speex' : 'audio/mpeg'
              const base64 = audioBuffer.toString('base64')
              return { success: true, audioData: `data:${mimeType};base64,${base64}` }
            }
          }
        } catch (e) {
          continue
        }
      }

      // Fallback: keywordList scan for matching audio keys with __gb_ format
      if (mdd.keywordList && mdd.keywordList.length > 0) {
        try {
          const keys: string[] = mdd.keywordList.map((k: any) => k.keyText || k.key || k.text || '').filter(Boolean)
          const audioKeys = keys.filter((k: string) =>
            /\.(mp3|wav|ogg|spx|m4a)$/i.test(k)
          )

          // 优先搜索包含 __gb_ 或 __us_ 的音频键（单词发音）
          const matchingKeys = audioKeys.filter((k: string) => {
            const keyLower = k.toLowerCase()
            return keyLower.includes(lowerWord + '__gb_') || 
                   keyLower.includes(lowerWord + '__us_') ||
                   keyLower.includes(lowerWord + '__uk_')
          })

          if (matchingKeys.length > 0) {
            // 按质量排序：越短越好（更精确的匹配）
            matchingKeys.sort((a, b) => a.length - b.length)
            
            const bestKey = matchingKeys[0]
            try {
              const result = mdd.locate(bestKey)
              if (result && result.definition) {
                const audioBuffer = Buffer.from(result.definition, 'base64')
                if (audioBuffer.length > 0) {
                  console.log(`[Audio] Found via keyword scan: ${bestKey}, size: ${audioBuffer.length}`)
                  const ext = path.extname(bestKey).toLowerCase()
                  const mimeType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : ext === '.spx' ? 'audio/speex' : 'audio/mpeg'
                  const base64 = audioBuffer.toString('base64')
                  return { success: true, audioData: `data:${mimeType};base64,${base64}` }
                }
              }
            } catch (e) { /* continue */ }
          }
        } catch (e) {
          console.error('[Audio] Error scanning keywordList:', e)
        }
      }
    }
  }

  return { success: false, error: 'Audio not found in any dictionary' }
}

export async function playExampleSentenceAudio(word: string, sentenceIndex: number = 1): Promise<{ success: boolean; audioData?: string; error?: string }> {
  const lowerWord = word.toLowerCase()
  console.log(`[Audio] === playExampleSentenceAudio called for: "${lowerWord}", sentence ${sentenceIndex} ===`)

  const configs = db.dictConfigs.filter((c: any) => c.enabled).sort((a: any, b: any) => a.order - b.order)

  // 先打印所有包含该单词的音频键，供用户判断格式
  for (const config of configs) {
    const mddInstances = mdictMddInstances.get(config.id)
    if (!mddInstances || mddInstances.length === 0) continue

    for (const mdd of mddInstances) {
      if (mdd.keywordList && mdd.keywordList.length > 0) {
        try {
          const keys: string[] = mdd.keywordList.map((k: any) => k.keyText || k.key || k.text || '').filter(Boolean)
          const audioKeys = keys.filter((k: string) =>
            /\.(mp3|wav|ogg|spx|m4a)$/i.test(k)
          )

          // 打印所有包含该单词的音频键（前30个）
          const allMatchingKeys = audioKeys.filter((k: string) =>
            k.toLowerCase().includes(lowerWord)
          ).slice(0, 30)

          if (allMatchingKeys.length > 0) {
            console.log(`[Audio] All audio keys containing "${lowerWord}" in ${config.name}:`)
            allMatchingKeys.forEach((key, idx) => {
              console.log(`[Audio] ${idx + 1}. ${key}`)
            })
          }

          // 如果是 detail 单词，额外打印 uk_pron 路径下的所有文件
          if (lowerWord === 'detail') {
            const detailKeys = audioKeys.filter((k: string) =>
              k.toLowerCase().includes('detai')
            ).slice(0, 50)
            if (detailKeys.length > 0) {
              console.log(`[Audio] === All 'detai' path keys in ${config.name} (first 50): ===`)
              detailKeys.forEach((key, idx) => {
                console.log(`[Audio] ${idx + 1}. ${key}`)
              })
            }
          }
        } catch (e) {
          console.error('[Audio] Error listing audio keys:', e)
        }
      }
    }
  }

  // 例句音频格式：word#_gbs_1.mp3, word#_gbs_2.mp3
  for (const config of configs) {
    const mddInstances = mdictMddInstances.get(config.id)
    if (!mddInstances || mddInstances.length === 0) continue

    console.log(`[Audio] Trying MDD in ${config.name} for sentence "${lowerWord}#_gbs_${sentenceIndex}"...`)

    // 例句音频路径格式: word#_gbs_1.mp3
    const sentencePaths = [
      `/${lowerWord}#_gbs_${sentenceIndex}.mp3`,
      `/${lowerWord}#_gbs_${sentenceIndex}.spx`,
    ]

    for (const mdd of mddInstances) {
      for (const resourceKey of sentencePaths) {
        try {
          const result = mdd.locate(resourceKey)
          if (result && result.definition) {
            const audioBuffer = Buffer.from(result.definition, 'base64')
            if (audioBuffer.length > 0) {
              console.log(`[Audio] Found sentence audio at ${resourceKey}, size: ${audioBuffer.length}`)
              const ext = path.extname(resourceKey).toLowerCase()
              const mimeType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : ext === '.spx' ? 'audio/speex' : 'audio/mpeg'
              const base64 = audioBuffer.toString('base64')
              return { success: true, audioData: `data:${mimeType};base64,${base64}` }
            }
          }
        } catch (e) {
          continue
        }
      }

      // Fallback: keywordList scan for _gbs_ format
      if (mdd.keywordList && mdd.keywordList.length > 0) {
        try {
          const keys: string[] = mdd.keywordList.map((k: any) => k.keyText || k.key || k.text || '').filter(Boolean)
          const audioKeys = keys.filter((k: string) =>
            /\.(mp3|wav|ogg|spx|m4a)$/i.test(k)
          )

          // 搜索包含 _gbs_ 的音频键（例句发音）
          const matchingKeys = audioKeys.filter((k: string) => {
            const keyLower = k.toLowerCase()
            return keyLower.includes(lowerWord + '_gbs_' + sentenceIndex) ||
                   keyLower.includes(lowerWord + '#_gbs_' + sentenceIndex)
          })

          if (matchingKeys.length > 0) {
            matchingKeys.sort((a, b) => a.length - b.length)
            
            const bestKey = matchingKeys[0]
            try {
              const result = mdd.locate(bestKey)
              if (result && result.definition) {
                const audioBuffer = Buffer.from(result.definition, 'base64')
                if (audioBuffer.length > 0) {
                  console.log(`[Audio] Found sentence audio via keyword scan: ${bestKey}, size: ${audioBuffer.length}`)
                  const ext = path.extname(bestKey).toLowerCase()
                  const mimeType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : ext === '.spx' ? 'audio/speex' : 'audio/mpeg'
                  const base64 = audioBuffer.toString('base64')
                  return { success: true, audioData: `data:${mimeType};base64,${base64}` }
                }
              }
            } catch (e) { /* continue */ }
          }
        } catch (e) {
          console.error('[Audio] Error scanning keywordList for sentence:', e)
        }
      }
    }
  }

  return { success: false, error: 'Sentence audio not found in any dictionary' }
}

export function playAudioByResourceKey(resourceKey: string): { success: boolean; audioPath?: string; error?: string } {
  const configs = db.dictConfigs.filter((c: any) => c.enabled).sort((a: any, b: any) => a.order - b.order)
  let normalizedKey = resourceKey.replace(/^sound:\/\//, '/').replace(/\\/g, '/')

  for (const config of configs) {
    const mddInstances = mdictMddInstances.get(config.id)
    if (!mddInstances || mddInstances.length === 0) continue

    for (const mdd of mddInstances) {
      try {
        const result = mdd.locate(normalizedKey)
        if (result && result.definition) {
          const audioBuffer = Buffer.from(result.definition, 'base64')
          if (audioBuffer.length > 0) {
            console.log(`[Audio] Found by resource key: ${normalizedKey}, size: ${audioBuffer.length}`)
            const tempDir = app.getPath('temp')
            const ext = path.extname(normalizedKey) || '.mp3'
            const tempFile = path.join(tempDir, `wordreview_audio_reskey_${Date.now()}${ext}`)
            fs.writeFileSync(tempFile, audioBuffer)
            return { success: true, audioPath: tempFile }
          }
        }
      } catch (e) {
        // continue
      }
    }
  }

  return { success: false, error: 'Audio not found' }
}

// ------------------------------------------------------------------
// Utility
// ------------------------------------------------------------------

function extractFromHtml(html: string): { meaning?: string; example?: string; examples?: string[]; definitions?: any[]; pos?: string; phonetic?: string; tags?: string[] } {
  try {
    // Helper: extract text from tags whose class attribute contains a given class name
    function extractByClass(className: string): string[] {
      const results: string[] = []
      // Match any tag where class="... def ..." (def as a standalone class name)
      const regex = new RegExp(`<[^>]*class="(?:[^"]*\\s)?${className}(?:\\s[^"]*)?"[^>]*>(.*?)<\\/[^>]+>`, 'gs')
      let match
      while ((match = regex.exec(html)) !== null) {
        const text = match[1].replace(/<[^>]+>/g, '').trim()
        if (text) results.push(text)
      }
      return results
    }

    // Try common definition class names in order of preference
    let defs = extractByClass('def')
    if (defs.length === 0) defs = extractByClass('d')
    if (defs.length === 0) defs = extractByClass('de')
    if (defs.length === 0) defs = extractByClass('dc') // Collins
    if (defs.length === 0) defs = extractByClass('sn') // sense number

    // Try to extract chinese translations if available
    const chns = extractByClass('chn')
    const trans = extractByClass('trans')

    // Fallback: if still no definitions found, strip all tags and parse plain text
    if (defs.length === 0) {
      const plainText = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
                            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
                            .replace(/<[^>]+>/g, ' ')
                            .replace(/\s+/g, ' ')
                            .trim()
      if (plainText.length > 0) {
        // Try to split by numbered definitions like "1. ... 2. ..."
        const numbered = plainText.split(/\s(?=\d+[\.、\)])\s*/).filter(s => s.trim().length > 5)
        if (numbered.length > 1) {
          defs = numbered.slice(0, 5)
        } else {
          // Just take the first meaningful chunk
          defs = [plainText.slice(0, 300)]
        }
      }
    }

    const definitions = defs.slice(0, 5).map((text: string, idx: number) => ({
      num: String(idx + 1),
      english: text,
      chinese: chns[idx] || trans[idx] || '',
    }))

    const meaning = defs[0] || ''

    // POS - flexible match
    const posMatch = html.match(/<[^>]*class="(?:[^"]*\s)?pos(?:\s[^"]*)?"[^>]*>(.*?)<\/[^>]+>/i)
    const pos = posMatch ? posMatch[1].replace(/<[^>]+>/g, '').trim() : ''

    // Phonetic - flexible match (also accepts 'phonetic')
    const phoneticMatch = html.match(/<[^>]*class="(?:[^"]*\s)?phon(?:etic)?(?:\s[^"]*)?"[^>]*>(.*?)<\/[^>]+>/i)
    const phonetic = phoneticMatch ? phoneticMatch[1].replace(/[\[\]]/g, '').trim() : ''

    // Examples - flexible match
    const exMatches = html.match(/<[^>]*class="(?:[^"]*\s)?x(?:\s[^"]*)?"[^>]*>(.*?)<\/[^>]+>/gis)
    const examples = exMatches ? exMatches.map((m: string) => m.replace(/<[^>]+>/g, '').trim()).filter(Boolean).slice(0, 5) : []

    // Tags - flexible match
    const tagMatches = html.match(/<[^>]*class="(?:[^"]*\s)?tag(?:\s[^"]*)?"[^>]*>(.*?)<\/[^>]+>/gi)
    const tags = tagMatches ? tagMatches.map((m: string) => m.replace(/<[^>]+>/g, '').trim()).filter(Boolean) : []

    return { meaning, pos, phonetic, examples, definitions, tags }
  } catch (e) {
    return {}
  }
}

function prepareDictHtmlWithDir(html: string, dir: string): string {
  if (!html.includes('@HOTMEDIA@') && !html.includes('src="')) return html

  const base = dir.replace(/\\/g, '/')
  return html
    .replace(/src="(?!http|data:)([^"]+)"/g, `src="file://${base}/$1"`)
    .replace(/href="(?!http|data:)([^"]+)"/g, `href="file://${base}/$1"`)
}

function toSimplifiedChinese(text: string): string {
  if (!text) return ''
  return text
}

function htmlToSimplifiedChinese(html: string): string {
  return html
}

export function closeAllResources(): void {
  console.log('[DB] Closing all dictionary resources...')
  for (const id of [...mdictInstances.keys()]) {
    unloadDictConfig(id)
  }
  mdictInstances.clear()
  mdictMddInstances.clear()
  mdictDirs.clear()
  dictAudioIndices.clear()
  dictMddIndices.clear()
  console.log('[DB] All dictionary resources closed')
}

// Module init
initDatabase()

export { db }

// Aliases for backward compatibility
export const listWordbooks = getWordbooks
export const listWords = getWords
export const createWord = addWord

// Missing functions - need to be implemented
export function getWordByText(word: string): Word | null {
  return db.words.find((w: any) => w.word.toLowerCase() === word.toLowerCase())?.id
    ? mapWord(db.words.find((w: any) => w.word.toLowerCase() === word.toLowerCase()))
    : null
}

export function getReviewStats(period?: string): ReviewStats {
  const totalWords = db.words.length
  const now = Date.now()
  const dueToday = db.words.filter((w: any) => w.next_review === null || w.next_review <= now).length
  const mastered = db.words.filter((w: any) => w.status === 'mastered').length
  const learning = db.words.filter((w: any) => w.status === 'learning').length
  const streakDays = getStreak()

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todaySec = Math.floor(today.getTime() / 1000)
  const todayLogs = db.reviewLogs.filter((l: any) => l.reviewed_at >= todaySec)
  const todayReviewed = todayLogs.length

  const avgFamiliarity = totalWords > 0
    ? Math.round(db.words.reduce((sum: number, w: any) => sum + (w.familiarity || 0), 0) / totalWords)
    : 0

  // weeklyTrend: last 7 days
  const weeklyTrend: Array<{ date: string; count: number }> = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const dSec = Math.floor(d.getTime() / 1000)
    const nextDSec = dSec + 24 * 60 * 60
    const count = db.reviewLogs.filter((l: any) => l.reviewed_at >= dSec && l.reviewed_at < nextDSec).length
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    weeklyTrend.push({ date: dateStr, count })
  }

  return {
    totalWords,
    dueToday,
    mastered,
    learning,
    streakDays,
    todayReviewed,
    avgFamiliarity,
    weeklyTrend,
  }
}

export function getHeatmapData(year?: number): HeatmapData[] {
  const targetYear = year || new Date().getFullYear()
  const dateMap = new Map<string, number>()
  for (const log of db.reviewLogs) {
    const d = new Date(log.reviewed_at * 1000)
    const logYear = d.getFullYear()
    if (logYear !== targetYear) continue
    const dateStr = `${logYear}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    dateMap.set(dateStr, (dateMap.get(dateStr) || 0) + 1)
  }
  const result: HeatmapData[] = []
  for (const [date, count] of dateMap) {
    result.push({ date, count })
  }
  return result.sort((a, b) => a.date.localeCompare(b.date))
}

export function getTodayCheck(): DailyCheck | null {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const row = db.dailyChecks.find((c: any) => c.date === dateStr)
  if (!row) return null
  return { id: row.id, date: row.date, reviewedCount: row.reviewedCount, newMastered: row.newMastered, streakAtDay: row.streak_at_day }
}

export function checkIn(reviewedCount: number = 1, newMastered: number = 0): DailyCheck {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  // Check if already checked in today
  const existing = db.dailyChecks.find((c: any) => c.date === dateStr)
  if (existing) {
    existing.reviewedCount += reviewedCount
    existing.newMastered += newMastered
    saveDb()
    return { id: existing.id, date: existing.date, reviewedCount: existing.reviewedCount, newMastered: existing.newMastered, streakAtDay: existing.streak_at_day }
  }

  // Calculate streak
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
  const yesterdayCheck = db.dailyChecks.find((c: any) => c.date === yesterdayStr)
  const streak = yesterdayCheck ? (yesterdayCheck.streak_at_day || 0) + 1 : 1

  const row: DailyCheckRow = {
    id: nextId('dailyChecks'),
    date: dateStr,
    reviewedCount,
    newMastered,
    streak_at_day: streak,
  }
  db.dailyChecks.push(row)
  saveDb()
  return { id: row.id, date: row.date, reviewedCount: row.reviewedCount, newMastered: row.newMastered, streakAtDay: row.streak_at_day }
}

export function getStreak(): number {
  return calculateStreak()
}

export function getDailyHistory(startDate?: string, endDate?: string): DailyCheck[] {
  let checks = [...db.dailyChecks].sort((a: any, b: any) => b.date.localeCompare(a.date))
  if (startDate) checks = checks.filter((c: any) => c.date >= startDate)
  if (endDate) checks = checks.filter((c: any) => c.date <= endDate)
  return checks.map((c: any) => ({ id: c.id, date: c.date, reviewedCount: c.reviewedCount, newMastered: c.newMastered, streakAtDay: c.streak_at_day }))
}

export function getMemoryDistribution() {
  const distribution = {
    learning: 0,
    reviewing: 0,
    mastered: 0,
  }
  for (const word of db.words) {
    if (word.status === 'learning') distribution.learning++
    else if (word.status === 'reviewing') distribution.reviewing++
    else if (word.status === 'mastered') distribution.mastered++
  }
  return distribution
}
