import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, BookOpen, Trash2, Edit3, X, Check } from 'lucide-react'
import type { Wordbook } from '../types'

export default function WordbookPage() {
  const navigate = useNavigate()
  const [wordbooks, setWordbooks] = useState<Wordbook[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  useEffect(() => { load() }, [])

  const load = async () => {
    const wbs = await window.wordbookAPI.list()
    setWordbooks(wbs)
  }

  const handleCreate = async () => {
    if (!name.trim()) return
    await window.wordbookAPI.create({ name: name.trim(), description: description.trim() })
    setName(''); setDescription(''); setShowCreate(false)
    load()
  }

  const handleUpdate = async (id: number) => {
    if (!name.trim()) return
    await window.wordbookAPI.update({ id, name: name.trim(), description: description.trim() })
    setEditingId(null); setName(''); setDescription('')
    load()
  }

  const handleDelete = async (id: number) => {
    await window.wordbookAPI.delete({ id })
    setDeleteConfirm(null)
    load()
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 600, color: '#2D2926' }}>词书</h1>
        <button
          onClick={() => setShowCreate(true)}
          data-hover
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', backgroundColor: '#2D2926', color: '#FAF8F5', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 500 }}
        >
          <Plus size={16} />
          新建词书
        </button>
      </div>

      {showCreate && (
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: 24, marginBottom: 20, boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>新建词书</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="词书名称" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14, outline: 'none' }} />
            <input value={description} onChange={e => setDescription(e.target.value)} placeholder="描述（选填）" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14, outline: 'none' }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleCreate} data-hover style={{ padding: '8px 18px', backgroundColor: '#E85A4F', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 500 }}>创建</button>
              <button onClick={() => { setShowCreate(false); setName(''); setDescription('') }} data-hover style={{ padding: '8px 18px', backgroundColor: 'transparent', border: '1px solid rgba(45,41,38,0.15)', borderRadius: 8, fontSize: 13, color: '#2D2926' }}>取消</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
        {wordbooks.map(wb => (
          <div
            key={wb.id}
            style={{ backgroundColor: '#fff', borderRadius: 12, padding: '22px 24px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)', position: 'relative' }}
          >
            {editingId === wb.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="名称" style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid rgba(45,41,38,0.12)', fontSize: 13 }} />
                <input value={description} onChange={e => setDescription(e.target.value)} placeholder="描述" style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid rgba(45,41,38,0.12)', fontSize: 13 }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => handleUpdate(wb.id)} data-hover style={{ padding: '6px 12px', backgroundColor: '#E85A4F', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12 }}>保存</button>
                  <button onClick={() => setEditingId(null)} data-hover style={{ padding: '6px 12px', backgroundColor: 'transparent', border: '1px solid rgba(45,41,38,0.15)', borderRadius: 6, fontSize: 12 }}>取消</button>
                </div>
              </div>
            ) : (
              <>
                <div onClick={() => navigate(`/wordbooks/${wb.id}`)} data-hover style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <BookOpen size={20} color="#E85A4F" />
                    <h3 style={{ fontSize: 16, fontWeight: 600, color: '#2D2926' }}>{wb.name}</h3>
                  </div>
                  <p style={{ fontSize: 12, color: 'rgba(45,41,38,0.45)', marginBottom: 12, lineHeight: 1.4 }}>{wb.description || '暂无描述'}</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 20, fontWeight: 600, fontFamily: '"Playfair Display", serif', color: '#2D2926' }}>{wb.wordCount}</span>
                    <span style={{ fontSize: 11, color: 'rgba(45,41,38,0.4)' }}>单词</span>
                  </div>
                </div>
                <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 6 }}>
                  <button
                    onClick={() => { setEditingId(wb.id); setName(wb.name); setDescription(wb.description) }}
                    data-hover
                    style={{ padding: 4, background: 'transparent', border: 'none', color: 'rgba(45,41,38,0.3)' }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(wb.id)}
                    data-hover
                    style={{ padding: 4, background: 'transparent', border: 'none', color: 'rgba(45,41,38,0.3)' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </>
            )}

            {deleteConfirm === wb.id && (
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                <p style={{ fontSize: 13, color: '#2D2926' }}>确认删除？</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => handleDelete(wb.id)} data-hover style={{ padding: '6px 14px', backgroundColor: '#F44336', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12 }}>删除</button>
                  <button onClick={() => setDeleteConfirm(null)} data-hover style={{ padding: '6px 14px', backgroundColor: 'transparent', border: '1px solid rgba(45,41,38,0.15)', borderRadius: 6, fontSize: 12 }}>取消</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
