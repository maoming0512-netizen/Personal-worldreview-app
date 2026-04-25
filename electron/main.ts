import { app, BrowserWindow, ipcMain, dialog, globalShortcut } from 'electron'
import path from 'path'
import fs from 'fs'
import type { ImportWord } from '../src/types'
import {
  initDatabase, listWordbooks, createWordbook, updateWordbook, deleteWordbook,
  listWords, getWord, getWordByText, createWord, updateWord, deleteWord,
  importWords, getDueWords, submitReview, getReviewStats, getHeatmapData,
  getTodayCheck, checkIn, getStreak, getDailyHistory,
  getSettings, updateSettings, searchDictionary, importDictionary, getDictionaryStatus,
  getMemoryDistribution,
  getDictLibraryPath, getDictLibraryInfo, setDictLibraryPath, scanDictLibrary, playWordAudio, playExampleSentenceAudio, playAudioByResourceKey,
  listDictionaries, addDictionary, removeDictionary, toggleDictionary, reorderDictionaries,
  closeAllResources
} from './db'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#FAF8F5',
    icon: path.join(
      app.isPackaged ? process.resourcesPath : process.cwd(),
      'public/icon.ico'
    ),
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.removeMenu()

  // Register Ctrl+Shift+I to toggle DevTools
  globalShortcut.register('CommandOrControl+Shift+I', () => {
    if (mainWindow) {
      mainWindow.webContents.toggleDevTools()
    }
  })

  mainWindow.on('close', (event) => {
    // Ensure all resources are released before window closes
    try {
      closeAllResources()
    } catch (e) {
      console.error('[Main] Error closing resources during window close:', e)
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  console.log('Initializing database...')
  initDatabase()
  console.log('Creating window...')
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('before-quit', () => {
  // Release all dictionary file handles to ensure clean exit
  try {
    closeAllResources()
  } catch (e) {
    console.error('[Main] Error closing resources before quit:', e)
  }
})

app.on('will-quit', () => {
  // Unregister all shortcuts
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ========== File Parsing Helpers ==========
function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  result.push(current.trim())
  return result.map(v => v.replace(/^"|"$/g, ''))
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().trim().replace(/[\s_-]/g, '')
}

function detectColumnIndex(headers: string[], ...candidates: string[]): number {
  const normalized = headers.map(normalizeHeader)
  for (const c of candidates) {
    const idx = normalized.indexOf(normalizeHeader(c))
    if (idx !== -1) return idx
  }
  return -1
}

function parseImportFile(filePath: string): ImportWord[] {
  const ext = path.extname(filePath).toLowerCase()
  const content = fs.readFileSync(filePath, 'utf-8')
  const words: ImportWord[] = []

  // --- JSON ---
  if (ext === '.json') {
    const data = JSON.parse(content)
    const arr = Array.isArray(data) ? data : data.words || []
    for (const item of arr) {
      if (item && item.word) {
        words.push({
          word: String(item.word).trim(),
          meaning: item.meaning || item.definition || item.translation || '',
          example: item.example || item.sentence || '',
          note: item.note || '',
        })
      }
    }
    return words
  }

  // --- CSV ---
  if (ext === '.csv') {
    const lines = content.split('\n').filter(l => l.trim())
    if (lines.length < 2) return words
    const headers = parseCSVLine(lines[0])
    const wordIdx = detectColumnIndex(headers, 'word', '单词', '词汇', 'term', 'name')
    const meaningIdx = detectColumnIndex(headers, 'meaning', 'definition', 'translation', '释义', '翻译', '意思', 'definition')
    const exampleIdx = detectColumnIndex(headers, 'example', 'sentence', '例句')
    const noteIdx = detectColumnIndex(headers, 'note', '注释', '备注')

    if (wordIdx === -1) {
      // No header detected, treat each line as: word,meaning,example,note
      for (const line of lines) {
        const parts = parseCSVLine(line)
        if (parts[0]) words.push({ word: parts[0], meaning: parts[1] || '', example: parts[2] || '', note: parts[3] || '' })
      }
      return words
    }

    for (let i = 1; i < lines.length; i++) {
      const parts = parseCSVLine(lines[i])
      if (parts[wordIdx]) {
        words.push({
          word: parts[wordIdx],
          meaning: meaningIdx >= 0 ? parts[meaningIdx] || '' : '',
          example: exampleIdx >= 0 ? parts[exampleIdx] || '' : '',
          note: noteIdx >= 0 ? parts[noteIdx] || '' : '',
        })
      }
    }
    return words
  }

  // --- Excel (.xlsx, .xls) ---
  if (ext === '.xlsx' || ext === '.xls') {
    const XLSX = require('xlsx')
    const workbook = XLSX.readFile(filePath)
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows: any[] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
    if (rows.length < 2) return words
    const headers = (rows[0] as string[]).map(String)
    const wordIdx = detectColumnIndex(headers, 'word', '单词', '词汇', 'term', 'name')
    const meaningIdx = detectColumnIndex(headers, 'meaning', 'definition', 'translation', '释义', '翻译', '意思')
    const exampleIdx = detectColumnIndex(headers, 'example', 'sentence', '例句')
    const noteIdx = detectColumnIndex(headers, 'note', '注释', '备注')

    const startRow = wordIdx === -1 ? 0 : 1
    for (let i = startRow; i < rows.length; i++) {
      const row = rows[i] as string[]
      const w = wordIdx === -1 ? row[0] : row[wordIdx]
      if (w) {
        words.push({
          word: String(w).trim(),
          meaning: meaningIdx >= 0 ? String(row[meaningIdx] || '') : '',
          example: exampleIdx >= 0 ? String(row[exampleIdx] || '') : '',
          note: noteIdx >= 0 ? String(row[noteIdx] || '') : '',
        })
      }
    }
    return words
  }

  // --- TXT / Plain text ---
  const lines = content.split('\n').filter(l => l.trim())
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    // Try tab-separated first
    if (trimmed.includes('\t')) {
      const parts = trimmed.split('\t')
      words.push({ word: parts[0].trim(), meaning: parts[1] || '', example: parts[2] || '', note: parts[3] || '' })
      continue
    }
    // Try "word: meaning" or "word=meaning"
    const sepMatch = trimmed.match(/^(.+?)[:=](.+)$/)
    if (sepMatch) {
      words.push({ word: sepMatch[1].trim(), meaning: sepMatch[2].trim(), example: '', note: '' })
      continue
    }
    // Fallback: one word per line
    words.push({ word: trimmed, meaning: '', example: '', note: '' })
  }

  return words
}

// ========== IPC Handlers - Wordbooks ==========
ipcMain.handle('wordbook:list', () => listWordbooks())
ipcMain.handle('wordbook:create', (_, data) => createWordbook(data.name, data.description))
ipcMain.handle('wordbook:update', (_, data) => updateWordbook(data.id, data.name, data.description))
ipcMain.handle('wordbook:delete', (_, data) => deleteWordbook(data.id))
ipcMain.handle('wordbook:importWords', async (_, data) => {
  try {
    const { filePath, wordbookId } = data
    const importList = parseImportFile(filePath)
    if (importList.length === 0) return { success: false, imported: 0, skipped: 0, error: '未能从文件中解析出有效单词数据，请检查文件格式' }
    const result = importWords(importList, wordbookId)
    return { success: true, ...result }
  } catch (e: any) {
    return { success: false, imported: 0, skipped: 0, error: e.message || '导入失败' }
  }
})

// ========== IPC Handlers - Words ==========
ipcMain.handle('word:list', (_, filters) => listWords(filters))
ipcMain.handle('word:get', (_, data) => getWord(data.id))
ipcMain.handle('word:getByText', (_, data) => getWordByText(data.word))
ipcMain.handle('word:create', (_, data) => createWord(data))
ipcMain.handle('word:update', (_, data) => updateWord(data.id, data))
ipcMain.handle('word:delete', (_, data) => deleteWord(data.id))
ipcMain.handle('word:import', (_, data) => importWords(data.words, data.wordbookId))
ipcMain.handle('word:searchDict', (_, data) => searchDictionary(data.word))

// ========== IPC Handlers - Review ==========
ipcMain.handle('review:getDue', (_, data) => getDueWords(data?.limit))
ipcMain.handle('review:submit', (_, data) => submitReview(data.wordId, data.rating))
ipcMain.handle('review:getStats', (_, data) => getReviewStats(data?.period))
ipcMain.handle('review:heatmap', (_, data) => getHeatmapData(data?.year))
ipcMain.handle('review:memoryDistribution', () => getMemoryDistribution())

// ========== IPC Handlers - Daily ==========
ipcMain.handle('daily:getToday', () => getTodayCheck())
ipcMain.handle('daily:checkIn', (_, data) => checkIn(data.reviewedCount, data.newMastered))
ipcMain.handle('daily:getStreak', () => getStreak())
ipcMain.handle('daily:getHistory', (_, data) => getDailyHistory(data.startDate, data.endDate))

// ========== IPC Handlers - Settings ==========
ipcMain.handle('settings:get', () => getSettings())
ipcMain.handle('settings:update', (_, data) => updateSettings(data))
ipcMain.handle('settings:export', async (_, data) => {
  try {
    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `wordreview-export.${data.format}`,
      filters: [{ name: data.format.toUpperCase(), extensions: [data.format] }],
    })
    if (!filePath) return { success: false }

    const words = listWords({ sort: 'word' })
    if (data.format === 'json') {
      fs.writeFileSync(filePath, JSON.stringify(words, null, 2))
    } else {
      // Simple CSV export
      const headers = ['word', 'meaning', 'example', 'note', 'status', 'familiarity']
      const lines = words.map(w => [w.word, w.meaning, (w as any).examples ? (w as any).examples.join('|') : (w as any).example || '', w.note, w.status, String(w.familiarity)].map(v => `"${(v || '').replace(/"/g, '""')}"`).join(','))
      fs.writeFileSync(filePath, [headers.join(','), ...lines].join('\n'))
    }
    return { success: true, filePath }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
})
ipcMain.handle('settings:importFile', async (_, data) => {
  try {
    const content = fs.readFileSync(data.filePath, 'utf-8')
    if (data.format === 'json') {
      const words = JSON.parse(content)
      return { success: true, imported: words.length }
    } else {
      // Simple CSV parse
      const lines = content.split('\n').filter(l => l.trim())
      return { success: true, imported: Math.max(0, lines.length - 1) }
    }
  } catch (e: any) {
    return { success: false, imported: 0, error: e.message }
  }
})

// ========== IPC Handlers - Dictionary ==========
ipcMain.handle('dict:import', (_, data) => importDictionary(data.filePath))
ipcMain.handle('dict:lookup', (_, data) => searchDictionary(data.word))
ipcMain.handle('dict:status', () => getDictionaryStatus())
ipcMain.handle('dict:getLibraryPath', () => getDictLibraryPath())
ipcMain.handle('dict:getLibraryInfo', () => getDictLibraryInfo())
ipcMain.handle('dict:selectLibraryFolder', async () => {
  if (!mainWindow) return { success: false, error: '主窗口未初始化' }
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: '选择词典库文件夹'
  })
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false }
  }
  const folderPath = result.filePaths[0]
  try {
    const scanResult = await scanDictLibrary(folderPath)
    let added = 0
    let skipped = 0
    for (const mdxPath of scanResult.mdxFiles) {
      try {
        addDictionary(mdxPath, scanResult.mddFiles, scanResult.audioFiles)
        added++
      } catch (e) {
        skipped++
        console.error('Failed to add dictionary:', mdxPath, e)
      }
    }
    // Save library path for compatibility
    await setDictLibraryPath(folderPath)
    return {
      success: true,
      path: folderPath,
      added,
      skipped,
      mdxCount: scanResult.mdxCount,
      mddCount: scanResult.mddFiles.length,
      audioCount: scanResult.audioCount
    }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
})
ipcMain.handle('dict:playAudio', (_, data) => {
  console.log(`[IPC] playAudio called for word: ${data.word}`)
  return playWordAudio(data.word)
})
ipcMain.handle('dict:playExampleSentenceAudio', async (_, data) => {
  console.log(`[IPC] playExampleSentenceAudio called for word: ${data.word}, sentence ${data.sentenceIndex || 1}`)
  return playExampleSentenceAudio(data.word, data.sentenceIndex || 1)
})
ipcMain.handle('dict:playAudioByResourceKey', (_, data) => {
  console.log(`[IPC] playAudioByResourceKey called for key: ${data.resourceKey}`)
  return playAudioByResourceKey(data.resourceKey)
})
ipcMain.handle('dict:listDictionaries', () => listDictionaries())
ipcMain.handle('dict:addDictionary', async () => {
  if (!mainWindow) return { success: false, error: '主窗口未初始化' }
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'MDict 词典', extensions: ['mdx'] }],
    title: '选择词典文件'
  })
  if (result.canceled || result.filePaths.length === 0) return { success: false }
  try {
    const config = addDictionary(result.filePaths[0])
    return { success: true, config }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
})
ipcMain.handle('dict:removeDictionary', (_, data) => {
  removeDictionary(data.id)
  return { success: true }
})
ipcMain.handle('dict:toggleDictionary', (_, data) => {
  toggleDictionary(data.id, data.enabled)
  return { success: true }
})
ipcMain.handle('dict:reorderDictionaries', (_, data) => {
  reorderDictionaries(data.orderedIds)
  return { success: true }
})
