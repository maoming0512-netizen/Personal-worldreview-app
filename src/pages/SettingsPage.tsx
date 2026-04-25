import { useState, useEffect } from 'react'
import { Download, Trash2, AlertTriangle, FolderOpen, Plus, ChevronUp, ChevronDown, Book } from 'lucide-react'
import type { AppSettings, DictionaryConfig } from '../types'

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>({ dailyLimit: 20, reminderTime: '20:00', reminderEnabled: false })
  const [dictionaries, setDictionaries] = useState<DictionaryConfig[]>([])
  const [message, setMessage] = useState('')
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, dicts] = await Promise.all([
          window.settingsAPI.get(),
          window.dictAPI.listDictionaries(),
        ])
        setSettings(s)
        setDictionaries(dicts || [])
      } catch (e) { console.error(e) }
    }
    load()
  }, [])

  const updateSetting = async (partial: Partial<AppSettings>) => {
    try {
      const updated = await window.settingsAPI.update(partial)
      setSettings(updated)
      setMessage('设置已保存')
      setTimeout(() => setMessage(''), 2000)
    } catch (e) { console.error(e) }
  }

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const result = await window.settingsAPI.export({ format })
      if (result.success) {
        setMessage(`已导出到 ${result.filePath}`)
        setTimeout(() => setMessage(''), 3000)
      }
    } catch (e) { console.error(e) }
  }

  const loadDictionaries = async () => {
    try {
      const dicts = await window.dictAPI.listDictionaries()
      setDictionaries(dicts || [])
    } catch (e) { console.error(e) }
  }

  const handleAddDictionary = async () => {
    try {
      const result = await window.dictAPI.addDictionary()
      if (result.success && result.config) {
        await loadDictionaries()
        setMessage(`已添加词典：${result.config.name}`)
        setTimeout(() => setMessage(''), 3000)
      }
    } catch (e) { console.error(e) }
  }

  const handleBatchAdd = async () => {
    try {
      const result = await window.dictAPI.selectLibraryFolder()
      if (result.success) {
        await loadDictionaries()
        setMessage(`批量添加完成：新增 ${result.added || 0} 个词典${result.skipped ? `，跳过 ${result.skipped} 个` : ''}`)
        setTimeout(() => setMessage(''), 3000)
      }
    } catch (e) { console.error(e) }
  }

  const handleToggleDictionary = async (id: number, enabled: boolean) => {
    try {
      await window.dictAPI.toggleDictionary({ id, enabled })
      setDictionaries(prev => prev.map(d => d.id === id ? { ...d, enabled } : d))
    } catch (e) { console.error(e) }
  }

  const handleRemoveDictionary = async (id: number) => {
    if (!confirm('确定要移除这个词典吗？（不会删除文件）')) return
    try {
      await window.dictAPI.removeDictionary({ id })
      await loadDictionaries()
    } catch (e) { console.error(e) }
  }

  const handleMoveDictionary = async (id: number, direction: -1 | 1) => {
    const idx = dictionaries.findIndex(d => d.id === id)
    if (idx === -1) return
    const newIdx = idx + direction
    if (newIdx < 0 || newIdx >= dictionaries.length) return
    const newOrder = [...dictionaries]
    const [moved] = newOrder.splice(idx, 1)
    newOrder.splice(newIdx, 0, moved)
    const orderedIds = newOrder.map(d => d.id)
    try {
      await window.dictAPI.reorderDictionaries({ orderedIds })
      setDictionaries(newOrder.map((d, i) => ({ ...d, order: i })))
    } catch (e) { console.error(e) }
  }

  const handleReset = async () => {
    try {
      setShowResetConfirm(false)
      setMessage('数据已重置')
      setTimeout(() => setMessage(''), 2000)
    } catch (e) { console.error(e) }
  }

  const enabledCount = dictionaries.filter(d => d.enabled).length

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 600, color: '#2D2926', marginBottom: 28 }}>设置</h1>

      {message && (
        <div style={{ marginBottom: 16, padding: '10px 16px', backgroundColor: 'rgba(76,175,80,0.08)', borderRadius: 8, color: '#4CAF50', fontSize: 13 }}>
          {message}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Review Settings */}
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '24px 28px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 18, color: '#2D2926' }}>复习设置</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>每日复习上限</div>
                <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.4)', marginTop: 2 }}>每天最多复习多少个单词</div>
              </div>
              <input
                type="number"
                value={settings.dailyLimit}
                onChange={e => updateSetting({ dailyLimit: Number(e.target.value) })}
                min={1}
                max={200}
                style={{ width: 80, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14, textAlign: 'center' }}
              />
            </div>
            <div style={{ height: 1, backgroundColor: 'rgba(45,41,38,0.06)' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>提醒时间</div>
                <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.4)', marginTop: 2 }}>每日复习提醒时间</div>
              </div>
              <input
                type="time"
                value={settings.reminderTime}
                onChange={e => updateSetting({ reminderTime: e.target.value })}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14 }}
              />
            </div>
            <div style={{ height: 1, backgroundColor: 'rgba(45,41,38,0.06)' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>启用提醒</div>
                <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.4)', marginTop: 2 }}>桌面通知提醒复习</div>
              </div>
              <button
                onClick={() => updateSetting({ reminderEnabled: !settings.reminderEnabled })}
                data-hover
                style={{
                  width: 44, height: 24, borderRadius: 12, border: 'none',
                  backgroundColor: settings.reminderEnabled ? '#E85A4F' : 'rgba(45,41,38,0.15)',
                  position: 'relative', transition: 'background-color 0.2s ease',
                }}
              >
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', backgroundColor: '#fff',
                  position: 'absolute', top: 2,
                  left: settings.reminderEnabled ? 22 : 2,
                  transition: 'left 0.2s ease',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                }} />
              </button>
            </div>
          </div>
        </div>

        {/* Dictionary Management */}
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '24px 28px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 18, color: '#2D2926' }}>词典管理</h3>

          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <button
              onClick={handleAddDictionary}
              data-hover
              style={{
                flex: 1, padding: '8px 14px', backgroundColor: '#2D2926', color: '#FAF8F5',
                border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <Plus size={14} /> 添加词典
            </button>
            <button
              onClick={handleBatchAdd}
              data-hover
              style={{
                flex: 1, padding: '8px 14px', backgroundColor: 'transparent', color: '#2D2926',
                border: '1px solid rgba(45,41,38,0.2)', borderRadius: 6, fontSize: 12, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <FolderOpen size={14} /> 从文件夹批量添加
            </button>
          </div>

          <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.5)', marginBottom: 12 }}>
            已启用 {enabledCount} 个，共 {dictionaries.length} 个词典 · 拖动或点击箭头调整查询优先级
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {dictionaries.length === 0 && (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'rgba(45,41,38,0.4)', fontSize: 13 }}>
                暂无词典，点击上方按钮添加
              </div>
            )}
            {dictionaries.map((dict, idx) => (
              <div
                key={dict.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 8,
                  backgroundColor: dict.enabled ? 'rgba(45,41,38,0.03)' : 'transparent',
                  border: '1px solid rgba(45,41,38,0.08)',
                  opacity: dict.enabled ? 1 : 0.6,
                }}
              >
                <Book size={14} color={dict.enabled ? '#E85A4F' : 'rgba(45,41,38,0.3)'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#2D2926' }}>{dict.name}</div>
                  <div style={{ fontSize: 10, color: 'rgba(45,41,38,0.4)', wordBreak: 'break-all', marginTop: 2 }}>{dict.mdxPath}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    onClick={() => handleMoveDictionary(dict.id, -1)}
                    disabled={idx === 0}
                    data-hover
                    style={{ padding: 4, background: 'transparent', border: 'none', cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.3 : 0.6 }}
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    onClick={() => handleMoveDictionary(dict.id, 1)}
                    disabled={idx === dictionaries.length - 1}
                    data-hover
                    style={{ padding: 4, background: 'transparent', border: 'none', cursor: idx === dictionaries.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === dictionaries.length - 1 ? 0.3 : 0.6 }}
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>
                <button
                  onClick={() => handleToggleDictionary(dict.id, !dict.enabled)}
                  data-hover
                  style={{
                    width: 36, height: 20, borderRadius: 10, border: 'none',
                    backgroundColor: dict.enabled ? '#E85A4F' : 'rgba(45,41,38,0.15)',
                    position: 'relative', transition: 'background-color 0.2s ease',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%', backgroundColor: '#fff',
                    position: 'absolute', top: 2,
                    left: dict.enabled ? 18 : 2,
                    transition: 'left 0.2s ease',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                  }} />
                </button>
                <button
                  onClick={() => handleRemoveDictionary(dict.id)}
                  data-hover
                  style={{ padding: 4, background: 'transparent', border: 'none', cursor: 'pointer', color: 'rgba(244,67,54,0.5)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Data Management */}
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '24px 28px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 18, color: '#2D2926' }}>数据管理</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Download size={16} color="#E85A4F" />
                <span style={{ fontSize: 13 }}>导出数据</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => handleExport('csv')} data-hover style={{ padding: '6px 14px', border: '1px solid rgba(45,41,38,0.12)', borderRadius: 6, fontSize: 12, backgroundColor: 'transparent' }}>CSV</button>
                <button onClick={() => handleExport('json')} data-hover style={{ padding: '6px 14px', border: '1px solid rgba(45,41,38,0.12)', borderRadius: 6, fontSize: 12, backgroundColor: 'transparent' }}>JSON</button>
              </div>
            </div>
          </div>
        </div>

        {/* About Developer */}
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '24px 28px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 18, color: '#2D2926' }}>关于开发者</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'rgba(45,41,38,0.4)', width: 60 }}>作者</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#2D2926' }}>及格万岁</span>
            </div>
            <div style={{ height: 1, backgroundColor: 'rgba(45,41,38,0.06)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'rgba(45,41,38,0.4)', width: 60 }}>联系方式</span>
              <span style={{ fontSize: 13, color: '#2D2926' }}>279364248@qq.com</span>
            </div>
            <div style={{ height: 1, backgroundColor: 'rgba(45,41,38,0.06)' }} />
            <div style={{ padding: '10px 14px', backgroundColor: 'rgba(76,175,80,0.06)', borderRadius: 8, marginTop: 4 }}>
              <span style={{ fontSize: 12, color: '#4CAF50', lineHeight: 1.6 }}>欢迎交流和反馈问题，你的每一条建议都会让这款应用变得更好！</span>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '24px 28px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)', border: '1px solid rgba(244,67,54,0.1)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 18, color: '#F44336' }}>危险操作</h3>
          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              data-hover
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 20px', backgroundColor: 'rgba(244,67,54,0.06)',
                color: '#F44336', border: '1px solid rgba(244,67,54,0.2)',
                borderRadius: 8, fontSize: 13, fontWeight: 500,
              }}
            >
              <Trash2 size={15} />
              重置所有数据
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', backgroundColor: 'rgba(244,67,54,0.06)', borderRadius: 8 }}>
                <AlertTriangle size={16} color="#F44336" />
                <span style={{ fontSize: 12, color: '#F44336' }}>此操作不可恢复，确定要删除所有数据吗？</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={handleReset} data-hover style={{ padding: '8px 16px', backgroundColor: '#F44336', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12 }}>确认重置</button>
                <button onClick={() => setShowResetConfirm(false)} data-hover style={{ padding: '8px 16px', backgroundColor: 'transparent', border: '1px solid rgba(45,41,38,0.15)', borderRadius: 6, fontSize: 12 }}>取消</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
