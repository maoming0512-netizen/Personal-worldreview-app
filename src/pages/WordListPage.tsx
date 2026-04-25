import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Search, ArrowLeft, Trash2, BookOpen, Play, Upload } from 'lucide-react'
import type { Word } from '../types'

export default function WordListPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [words, setWords] = useState<Word[]>([])
  const [wordbookName, setWordbookName] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [importMessage, setImportMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { load() }, [id, search, statusFilter])

  const load = async () => {
    setLoading(true)
    try {
      const wbs = await window.wordbookAPI.list()
      const wb = wbs.find(w => w.id === Number(id))
      setWordbookName(wb?.name || '')
      const filters: any = { wordbookId: Number(id), sort: 'created_at' }
      if (search) filters.search = search
      if (statusFilter) filters.status = statusFilter
      const ws = await window.wordAPI.list(filters)
      setWords(ws)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const handleDelete = async (wordId: number) => {
    if (!confirm('确定删除这个单词？')) return
    await window.wordAPI.delete({ id: wordId })
    load()
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const result = await window.wordbookAPI.importWords({ filePath: file.path, wordbookId: Number(id) })
      if (result.success) {
        setImportMessage(`导入完成：成功 ${result.imported} 个，跳过 ${result.skipped} 个`)
        load()
      } else {
        setImportMessage(`导入失败：${result.error || '未知错误'}`)
      }
    } catch (err: any) {
      setImportMessage(`导入失败：${err.message || '未知错误'}`)
    }
    setTimeout(() => setImportMessage(''), 4000)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/wordbooks')} data-hover style={{ background: 'transparent', border: 'none', color: '#2D2926', padding: 8 }}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 24, fontWeight: 600, color: '#2D2926' }}>{wordbookName}</h1>
            <p style={{ fontSize: 12, color: 'rgba(45,41,38,0.4)' }}>{words.length} 个单词</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json,.txt,.xlsx,.xls"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <button
            onClick={handleImportClick}
            data-hover
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 20px', backgroundColor: '#2D2926', color: '#FAF8F5',
              border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 500,
            }}
          >
            <Upload size={14} />
            批量导入
          </button>
          <button
            onClick={() => navigate('/review', { state: { drill: true, wordbookId: Number(id) } })}
            data-hover
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 20px', backgroundColor: '#E85A4F', color: '#fff',
              border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 500,
            }}
          >
            <Play size={14} />
            刷此书
          </button>
        </div>
      </div>

      {importMessage && (
        <div style={{ marginBottom: 16, padding: '10px 16px', backgroundColor: 'rgba(76,175,80,0.08)', borderRadius: 8, color: '#4CAF50', fontSize: 13 }}>
          {importMessage}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(45,41,38,0.3)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="搜索单词或释义..."
            style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid rgba(45,41,38,0.12)', fontSize: 13, outline: 'none', backgroundColor: '#fff' }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(45,41,38,0.12)', fontSize: 13, outline: 'none', backgroundColor: '#fff' }}
        >
          <option value="">全部状态</option>
          <option value="learning">学习中</option>
          <option value="mastered">已掌握</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ backgroundColor: '#fff', borderRadius: 12, boxShadow: '0 1px 3px rgba(45,41,38,0.06)', overflow: 'hidden' }}>
        {words.map((w, i) => (
          <div
            key={w.id}
            onClick={() => navigate(`/words/${w.id}`)}
            data-hover
            className="hover-row"
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 3fr 1fr 1fr auto',
              gap: 16,
              alignItems: 'center',
              padding: '14px 20px',
              borderBottom: i < words.length - 1 ? '1px solid rgba(45,41,38,0.06)' : 'none',
              fontSize: 13,
            }}
          >
            <span style={{ fontWeight: 600 }}>{w.word}</span>
            <span style={{ opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.meaning}</span>
            <span style={{ fontSize: 11, opacity: 0.5 }}>{w.nextReview ? new Date(w.nextReview).toLocaleDateString('zh-CN') : '待复习'}</span>
            <span style={{ fontSize: 11 }}>
              <span style={{
                padding: '3px 8px',
                borderRadius: 10,
                backgroundColor: w.status === 'mastered' ? 'rgba(76,175,80,0.1)' : 'rgba(255,152,0,0.1)',
                color: w.status === 'mastered' ? '#4CAF50' : '#FF9800',
                fontWeight: 500,
              }}>
                {w.status === 'mastered' ? '已掌握' : '学习中'}
              </span>
            </span>
            <button
              onClick={e => { e.stopPropagation(); handleDelete(w.id) }}
              data-hover
              style={{ background: 'transparent', border: 'none', color: 'rgba(45,41,38,0.3)', padding: 4 }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {words.length === 0 && !loading && (
          <div style={{ padding: 48, textAlign: 'center', color: 'rgba(45,41,38,0.35)', fontSize: 13 }}>
            暂无单词
          </div>
        )}
      </div>
    </div>
  )
}
