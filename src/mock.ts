// Mock API layer for browser preview
import type { Word, Wordbook, DictEntry, ReviewStats, HeatmapData, DailyCheck, AppSettings, ImportWord } from './types'

const now = Date.now()
const day = 24 * 3600 * 1000

const mockWordbooks: Wordbook[] = [
  { id: 1, name: '托福核心词汇', description: '托福考试高频词汇', createdAt: now - 30 * day, wordCount: 45 },
  { id: 2, name: '工作英语', description: '商务场景常用表达', createdAt: now - 20 * day, wordCount: 28 },
  { id: 3, name: '日语N2', description: '日语能力考N2词汇', createdAt: now - 10 * day, wordCount: 15 },
]

const mockWords: Word[] = [
  { id: 1, word: 'serendipity', meaning: '意外发现珍奇事物的本领；机缘凑巧', example: 'Meeting her was pure serendipity.', examples: ['Meeting her was pure serendipity.', 'Some of the best scientific discoveries are the result of serendipity.', 'The book came into my life through sheer serendipity.'], note: '写作常用', wordbookId: 1, wordbookName: '托福核心词汇', interval: 6, repetitions: 3, ef: 2.5, nextReview: now - day, lastReview: now - 7 * day, reviewCount: 5, mistakeCount: 1, familiarity: 60, status: 'learning', createdAt: now - 30 * day },
  { id: 2, word: 'ephemeral', meaning: '短暂的，朝生暮死的', example: 'Fashions are ephemeral, changing with every season.', examples: ['Fashions are ephemeral, changing with every season.', 'The beauty of cherry blossoms is ephemeral but unforgettable.', 'His fame proved ephemeral, fading within a year.'], note: '形容词', wordbookId: 1, wordbookName: '托福核心词汇', interval: 1, repetitions: 1, ef: 2.36, nextReview: now - 2 * day, lastReview: now - day, reviewCount: 3, mistakeCount: 2, familiarity: 30, status: 'learning', createdAt: now - 25 * day },
  { id: 3, word: 'ubiquitous', meaning: '无所不在的，普遍的', example: 'Smartphones have become ubiquitous in modern society.', examples: ['Smartphones have become ubiquitous in modern society.', 'Coffee shops seem ubiquitous in this neighborhood.', 'His style of design is ubiquitous in architecture today.'], note: '', wordbookId: 1, wordbookName: '托福核心词汇', interval: 10, repetitions: 4, ef: 2.7, nextReview: now + 3 * day, lastReview: now - 7 * day, reviewCount: 8, mistakeCount: 0, familiarity: 85, status: 'mastered', createdAt: now - 28 * day },
  { id: 4, word: 'pragmatic', meaning: '实用的，务实的', example: 'We need a pragmatic approach to solve this problem.', examples: ['We need a pragmatic approach to solve this problem.', 'She took a pragmatic view of the situation.', 'A pragmatic solution is better than a perfect but impractical one.'], note: '', wordbookId: 2, wordbookName: '工作英语', interval: 6, repetitions: 2, ef: 2.5, nextReview: now - day, lastReview: now - 5 * day, reviewCount: 4, mistakeCount: 1, familiarity: 50, status: 'learning', createdAt: now - 15 * day },
  { id: 5, word: 'stakeholder', meaning: '利益相关者', example: 'We need to consider all stakeholders in this decision.', examples: ['We need to consider all stakeholders in this decision.', 'Every stakeholder should have a voice in this project.', 'The key stakeholders met to discuss the proposal.'], note: '商务必背', wordbookId: 2, wordbookName: '工作英语', interval: 3, repetitions: 2, ef: 2.46, nextReview: now + day, lastReview: now - 2 * day, reviewCount: 3, mistakeCount: 0, familiarity: 55, status: 'learning', createdAt: now - 12 * day },
  { id: 6, word: 'leverage', meaning: '杠杆作用；充分利用', example: 'We can leverage our existing network to expand.', examples: ['We can leverage our existing network to expand.', 'The company used debt to leverage its investments.', 'We should leverage technology to improve efficiency.'], note: '动词', wordbookId: 2, wordbookName: '工作英语', interval: 15, repetitions: 5, ef: 2.8, nextReview: now + 10 * day, lastReview: now - 5 * day, reviewCount: 10, mistakeCount: 0, familiarity: 90, status: 'mastered', createdAt: now - 20 * day },
  { id: 7, word: '固然', meaning: '確かに〜だが', example: 'それは固然のことだ。', examples: ['それは固然のことだ。', '固然その意見は正しいが、実行は難しい。'], note: 'N2语法', wordbookId: 3, wordbookName: '日语N2', interval: 1, repetitions: 0, ef: 2.5, nextReview: now - 3 * day, lastReview: null, reviewCount: 0, mistakeCount: 0, familiarity: 0, status: 'learning', createdAt: now - 5 * day },
  { id: 8, word: 'magnanimous', meaning: '宽宏大量的，慷慨的', example: 'He was magnanimous in victory, praising his opponent.', examples: ['He was magnanimous in victory, praising his opponent.', 'She was magnanimous enough to forgive their mistake.', 'It was magnanimous of him to share the credit.'], note: '高级词汇', wordbookId: 1, wordbookName: '托福核心词汇', interval: 4, repetitions: 2, ef: 2.5, nextReview: now - day, lastReview: now - 3 * day, reviewCount: 3, mistakeCount: 1, familiarity: 45, status: 'learning', createdAt: now - 22 * day },
]

const mockStats: ReviewStats = {
  totalWords: 88,
  dueToday: 5,
  mastered: 42,
  learning: 46,
  streakDays: 12,
  todayReviewed: 3,
  avgFamiliarity: 58,
  weeklyTrend: [
    { date: '2026-04-13', count: 12 },
    { date: '2026-04-14', count: 15 },
    { date: '2026-04-15', count: 8 },
    { date: '2026-04-16', count: 20 },
    { date: '2026-04-17', count: 18 },
    { date: '2026-04-18', count: 10 },
    { date: '2026-04-19', count: 3 },
  ]
}

const mockHeatmap: HeatmapData[] = Array.from({ length: 120 }, (_, i) => {
  const d = new Date()
  d.setDate(d.getDate() - 119 + i)
  const dateStr = d.toISOString().split('T')[0]
  const count = Math.random() > 0.3 ? Math.floor(Math.random() * 25) : 0
  return { date: dateStr, count }
})

export function setupMocks() {
  // Skip mocks when running in Electron (APIs provided by preload)
  if ((window as any).wordbookAPI) return

  ;(window as any).wordbookAPI = {
    list: async () => mockWordbooks,
    create: async (d: any) => ({ id: Date.now(), ...d, createdAt: Date.now(), wordCount: 0 }),
    update: async (d: any) => ({ ...mockWordbooks.find(w => w.id === d.id), ...d }),
    delete: async () => true,
  }

  ;(window as any).wordAPI = {
    list: async (filters?: any) => {
      let ws = [...mockWords]
      if (filters?.wordbookId) ws = ws.filter(w => w.wordbookId === filters.wordbookId)
      if (filters?.status) ws = ws.filter(w => w.status === filters.status)
      if (filters?.search) {
        const s = filters.search.toLowerCase()
        ws = ws.filter(w => w.word.toLowerCase().includes(s) || w.meaning.toLowerCase().includes(s))
      }
      if (filters?.limit) ws = ws.slice(0, filters.limit)
      return ws
    },
    get: async (d: any) => mockWords.find(w => w.id === d.id) || null,
    getByText: async (d: any) => mockWords.find(w => w.word.toLowerCase() === d.word.toLowerCase()) || null,
    create: async (d: any) => ({ id: Date.now(), interval: 0, repetitions: 0, ef: 2.5, nextReview: null, lastReview: null, reviewCount: 0, mistakeCount: 0, familiarity: 0, status: 'learning' as const, createdAt: Date.now(), wordbookId: d.wordbookId || null, wordbookName: d.wordbookId ? mockWordbooks.find(wb => wb.id === d.wordbookId)?.name : undefined, ...d }),
    update: async (d: any) => ({ ...mockWords.find(w => w.id === d.id), ...d }),
    delete: async () => true,
    import: async () => ({ imported: 12, skipped: 2 }),
    searchDict: async (d: any) => {
      const dict: DictEntry[] = [
        { id: 1, word: 'serendipity', phonetic: '/ˌserənˈdɪpəti/', pos: 'n.', meaning: '意外发现珍奇事物的本领；机缘凑巧', example: 'Meeting her was pure serendipity.', examples: ['Meeting her was pure serendipity.'] },
        { id: 2, word: 'ephemeral', phonetic: '/ɪˈfemərəl/', pos: 'adj.', meaning: '短暂的，朝生暮死的', example: 'Fashions are ephemeral.', examples: ['Fashions are ephemeral.'] },
      ]
      return dict.filter(e => e.word.toLowerCase().startsWith(d.word.toLowerCase()))
    },
  }

  ;(window as any).reviewAPI = {
    getDue: async () => mockWords.filter(w => !w.nextReview || w.nextReview <= Date.now()).slice(0, 10),
    submit: async () => ({ nextReview: Date.now() + 3 * day, interval: 3, familiarity: 55 }),
    getStats: async () => mockStats,
    heatmap: async () => mockHeatmap,
  }

  ;(window as any).dailyAPI = {
    getToday: async () => ({ id: 1, date: '2026-04-19', reviewedCount: 3, newMastered: 2, streakAtDay: 12 }),
    checkIn: async () => ({ id: 1, date: '2026-04-19', reviewedCount: 4, newMastered: 3, streakAtDay: 12 }),
    getStreak: async () => 12,
    getHistory: async () => [],
  }

  ;(window as any).settingsAPI = {
    get: async (): Promise<AppSettings> => ({ dailyLimit: 20, reminderTime: '20:00', reminderEnabled: false }),
    update: async (d: any) => d,
    export: async () => ({ success: true, filePath: 'C:/Users/Export/wordreview.json' }),
    importFile: async () => ({ success: true, imported: 50 }),
  }

  ;(window as any).dictAPI = {
    import: async () => ({ success: true, imported: 50000 }),
    lookup: async (d: any) => [{ id: 1, word: d.word, phonetic: '/test/', pos: 'n.', meaning: '测试释义', example: 'This is a test.', examples: ['This is a test.'] }],
    status: async () => ({ hasDict: true, entryCount: 50000 }),
    getLibraryPath: async () => null,
    getLibraryInfo: async () => ({ mdxCount: 0, mddCount: 0, audioCount: 0 }),
    selectLibraryFolder: async () => ({ 
      success: false, 
      error: '浏览器模式下无法选择文件夹，请在 Electron 桌面应用中使用此功能' 
    }),
    playAudio: async () => ({ success: false, error: '浏览器模式下无法播放音频' }),
    playExampleSentenceAudio: async () => ({ success: false, error: '浏览器模式下无法播放音频' }),
    playAudioByResourceKey: async () => ({ success: false, error: '浏览器模式下无法播放音频' }),
  }
}
