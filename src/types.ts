export type WordStatus = 'learning' | 'mastered' | 'archived'
export type Rating = 1 | 2 | 3 | 4
export type ReviewMode = 'flashcard' | 'choice' | 'spelling' | 'sentence'

export interface Wordbook {
  id: number
  name: string
  description: string
  createdAt: number
  wordCount: number
}

export interface Word {
  id: number
  word: string
  meaning: string
  example: string
  examples?: string[]
  note: string
  wordbookId: number | null
  wordbookName?: string
  interval: number
  repetitions: number
  ef: number
  nextReview: number | null
  lastReview: number | null
  reviewCount: number
  mistakeCount: number
  familiarity: number
  status: WordStatus
  createdAt: number
}

export interface ReviewLog {
  id: number
  wordId: number
  rating: Rating
  oldInterval: number
  newInterval: number
  oldEf: number
  newEf: number
  nextReview: number
  reviewedAt: number
}

export interface DailyCheck {
  id: number
  date: string
  reviewedCount: number
  newMastered: number
  streakAtDay: number
}

export interface AppSettings {
  dailyLimit: number
  reminderTime: string
  reminderEnabled: boolean
}

export interface DictDefinition {
  num?: string
  usage?: string
  english: string
  chinese: string
}

export interface DictEntry {
  id: number
  word: string
  phonetic: string
  pos: string
  meaning: string
  example: string
  examples?: string[]
  html?: string
  definitions?: DictDefinition[]
  tags?: string[]
  source?: string
}

export interface DictionaryConfig {
  id: number
  name: string
  mdxPath: string
  mddFiles: string[]
  enabled: boolean
  order: number
}

export interface ReviewStats {
  totalWords: number
  dueToday: number
  mastered: number
  learning: number
  streakDays: number
  todayReviewed: number
  avgFamiliarity: number
  weeklyTrend: Array<{ date: string; count: number }>
}

export interface HeatmapData {
  date: string
  count: number
}

export interface ImportWord {
  word: string
  meaning?: string
  example?: string
  examples?: string[]
  note?: string
}

export interface ReviewSession {
  word: Word
  rating?: Rating
  mode: ReviewMode
}
