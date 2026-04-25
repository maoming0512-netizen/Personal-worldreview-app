import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('wordbookAPI', {
  list: () => ipcRenderer.invoke('wordbook:list'),
  create: (data: any) => ipcRenderer.invoke('wordbook:create', data),
  update: (data: any) => ipcRenderer.invoke('wordbook:update', data),
  delete: (data: any) => ipcRenderer.invoke('wordbook:delete', data),
  importWords: (data: any) => ipcRenderer.invoke('wordbook:importWords', data),
})

contextBridge.exposeInMainWorld('wordAPI', {
  list: (filters?: any) => ipcRenderer.invoke('word:list', filters),
  get: (data: any) => ipcRenderer.invoke('word:get', data),
  getByText: (data: any) => ipcRenderer.invoke('word:getByText', data),
  create: (data: any) => ipcRenderer.invoke('word:create', data),
  update: (data: any) => ipcRenderer.invoke('word:update', data),
  delete: (data: any) => ipcRenderer.invoke('word:delete', data),
  import: (data: any) => ipcRenderer.invoke('word:import', data),
  searchDict: async (data: any) => {
    console.log('wordAPI.searchDict called with:', data)
    try {
      const result = await ipcRenderer.invoke('word:searchDict', data)
      console.log('wordAPI.searchDict result:', result)
      return result
    } catch (error) {
      console.error('wordAPI.searchDict error:', error)
      throw error
    }
  },
})

contextBridge.exposeInMainWorld('reviewAPI', {
  getDue: (data?: any) => ipcRenderer.invoke('review:getDue', data),
  submit: (data: any) => ipcRenderer.invoke('review:submit', data),
  getStats: (data?: any) => ipcRenderer.invoke('review:getStats', data),
  heatmap: (data?: any) => ipcRenderer.invoke('review:heatmap', data),
  memoryDistribution: () => ipcRenderer.invoke('review:memoryDistribution'),
})

contextBridge.exposeInMainWorld('dailyAPI', {
  getToday: () => ipcRenderer.invoke('daily:getToday'),
  checkIn: (data: any) => ipcRenderer.invoke('daily:checkIn', data),
  getStreak: () => ipcRenderer.invoke('daily:getStreak'),
  getHistory: (data: any) => ipcRenderer.invoke('daily:getHistory', data),
})

contextBridge.exposeInMainWorld('settingsAPI', {
  get: () => ipcRenderer.invoke('settings:get'),
  update: (data: any) => ipcRenderer.invoke('settings:update', data),
  export: (data: any) => ipcRenderer.invoke('settings:export', data),
  importFile: (data: any) => ipcRenderer.invoke('settings:importFile', data),
})

contextBridge.exposeInMainWorld('dictAPI', {
  import: (data: any) => ipcRenderer.invoke('dict:import', data),
  lookup: (data: any) => ipcRenderer.invoke('dict:lookup', data),
  status: () => ipcRenderer.invoke('dict:status'),
  getLibraryPath: () => ipcRenderer.invoke('dict:getLibraryPath'),
  getLibraryInfo: () => ipcRenderer.invoke('dict:getLibraryInfo'),
  selectLibraryFolder: () => ipcRenderer.invoke('dict:selectLibraryFolder'),
  playAudio: (data: any) => ipcRenderer.invoke('dict:playAudio', data),
  playExampleSentenceAudio: (data: any) => ipcRenderer.invoke('dict:playExampleSentenceAudio', data),
  playAudioByResourceKey: (data: any) => ipcRenderer.invoke('dict:playAudioByResourceKey', data),
  listDictionaries: () => ipcRenderer.invoke('dict:listDictionaries'),
  addDictionary: () => ipcRenderer.invoke('dict:addDictionary'),
  removeDictionary: (data: any) => ipcRenderer.invoke('dict:removeDictionary', data),
  toggleDictionary: (data: any) => ipcRenderer.invoke('dict:toggleDictionary', data),
  reorderDictionaries: (data: any) => ipcRenderer.invoke('dict:reorderDictionaries', data),
})
