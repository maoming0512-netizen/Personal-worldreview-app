import { Word, Wordbook, DictEntry, ReviewStats, HeatmapData, DailyCheck, AppSettings, ImportWord, DictionaryConfig } from './types'

declare global {
  interface Window {
    wordbookAPI: {
      list: () => Promise<Wordbook[]>
      create: (data: { name: string; description?: string }) => Promise<Wordbook>
      update: (data: { id: number; name?: string; description?: string }) => Promise<Wordbook>
      delete: (data: { id: number }) => Promise<boolean>
      importWords: (data: { filePath: string; wordbookId: number }) => Promise<{ success: boolean; imported: number; skipped: number; error?: string }>
    }
    wordAPI: {
      list: (filters?: { wordbookId?: number; status?: string; search?: string; sort?: string; limit?: number }) => Promise<Word[]>
      get: (data: { id: number }) => Promise<Word | null>
      getByText: (data: { word: string }) => Promise<Word | null>
      create: (data: { word: string; meaning?: string; example?: string; examples?: string[]; note?: string; wordbookId?: number }) => Promise<Word>
      update: (data: { id: number; word?: string; meaning?: string; example?: string; examples?: string[]; note?: string; wordbookId?: number }) => Promise<Word>
      delete: (data: { id: number }) => Promise<boolean>
      import: (data: { words: ImportWord[]; wordbookId?: number }) => Promise<{ imported: number; skipped: number }>
      searchDict: (data: { word: string }) => Promise<DictEntry[] | null>
    }
    reviewAPI: {
      getDue: (data?: { limit?: number }) => Promise<Word[]>
      submit: (data: { wordId: number; rating: 1 | 2 | 3 | 4 }) => Promise<{ nextReview: number; interval: number; familiarity: number }>
      getStats: (data?: { period?: '7d' | '30d' | '90d' }) => Promise<ReviewStats>
      heatmap: (data?: { year?: number }) => Promise<HeatmapData[]>
      memoryDistribution: () => Promise<{ stage: string; label: string; count: number; color: string }[]>
    }
    dailyAPI: {
      getToday: () => Promise<DailyCheck | null>
      checkIn: (data: { reviewedCount: number; newMastered: number }) => Promise<DailyCheck>
      getStreak: () => Promise<number>
      getHistory: (data: { startDate: string; endDate: string }) => Promise<DailyCheck[]>
    }
    settingsAPI: {
      get: () => Promise<AppSettings>
      update: (data: Partial<AppSettings>) => Promise<AppSettings>
      export: (data: { format: 'csv' | 'json' }) => Promise<{ success: boolean; filePath?: string; error?: string }>
      importFile: (data: { filePath: string; format: 'csv' | 'json' }) => Promise<{ success: boolean; imported: number; error?: string }>
    }
    dictAPI: {
      import: (data: { filePath: string }) => Promise<{ success: boolean; imported: number }>
      lookup: (data: { word: string }) => Promise<DictEntry[] | null>
      status: () => Promise<{ hasDict: boolean; entryCount: number }>
      getLibraryPath: () => Promise<string | null>
      getLibraryInfo: () => Promise<{ mdxCount: number; mddCount: number; audioCount: number } | null>
      selectLibraryFolder: () => Promise<{ success: boolean; path?: string; mdxCount?: number; mddCount?: number; audioCount?: number; added?: number; skipped?: number; error?: string }>
      playAudio: (data: { word: string }) => Promise<{ success: boolean; audioPath?: string; audioData?: string; error?: string }>
      playExampleSentenceAudio: (data: { word: string; sentenceIndex?: number }) => Promise<{ success: boolean; audioData?: string; error?: string }>
      playAudioByResourceKey: (data: { resourceKey: string }) => Promise<{ success: boolean; audioPath?: string; error?: string }>
      listDictionaries: () => Promise<DictionaryConfig[]>
      addDictionary: () => Promise<{ success: boolean; config?: DictionaryConfig; error?: string }>
      removeDictionary: (data: { id: number }) => Promise<{ success: boolean }>
      toggleDictionary: (data: { id: number; enabled: boolean }) => Promise<{ success: boolean }>
      reorderDictionaries: (data: { orderedIds: number[] }) => Promise<{ success: boolean }>
    }
  }
}
export {}
