import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit3, Trash2, BookOpen, TrendingUp, Clock, AlertCircle } from 'lucide-react'
import type { Word } from '../types'

export default function WordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [word, setWord] = useState<Word | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<Partial<Word>>({})

  useEffect(() => { load() }, [id])

  const load = async () => {
    try {
      const w = await window.wordAPI.get({ id: Number(id) })
      setWord(w)
      if (w) {
        // When loading, if we have examples array, join with newlines for editing
        const examplesText = w.examples && w.examples.length > 0 ? w.examples.join('\n') : w.example
        setEditData({ ...w, example: examplesText })
      }
    } catch (e) { console.error(e) }
  }

  const handleUpdate = async () => {
    if (!word) return
    // When saving, split example text into examples array
    const examples = editData.example ? editData.example.split('\n').filter(s => s.trim()) : []
    await window.wordAPI.update({
      id: word.id,
      word: editData.word,
      meaning: editData.meaning,
      example: examples[0] || '',
      examples: examples.length > 0 ? examples : undefined,
      note: editData.note,
      wordbookId: editData.wordbookId === null ? undefined : editData.wordbookId,
    })
    setIsEditing(false)
    load()
  }

  const handleDelete = async () => {
    if (!word || !confirm('确定删除这个单词？')) return
    await window.wordAPI.delete({ id: word.id })
    navigate(-1)
  }

  if (!word) return <div style={{ textAlign: 'center', padding: 48, color: 'rgba(45,41,38,0.4)' }}>加载中...</div>

  // Get all examples to display
  const displayExamples = word.examples && word.examples.length > 0
    ? word.examples
    : (word.example ? [word.example] : [])

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <button onClick={() => navigate(-1)} data-hover style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'transparent', border: 'none', color: '#2D2926', fontSize: 13 }}>
          <ArrowLeft size={18} />
          返回
        </button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setIsEditing(!isEditing)} data-hover style={{ padding: '8px 14px', backgroundColor: 'transparent', border: '1px solid rgba(45,41,38,0.15)', borderRadius: 8, fontSize: 12, color: '#2D2926', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Edit3 size={14} />
            {isEditing ? '取消' : '编辑'}
          </button>
          <button onClick={handleDelete} data-hover style={{ padding: '8px 14px', backgroundColor: 'transparent', border: '1px solid rgba(244,67,54,0.3)', borderRadius: 8, fontSize: 12, color: '#F44336', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Trash2 size={14} />
            删除
          </button>
        </div>
      </div>

      {isEditing ? (
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: 28, boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>单词</label>
              <input value={editData.word || ''} onChange={e => setEditData({ ...editData, word: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14 }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>释义</label>
              <input value={editData.meaning || ''} onChange={e => setEditData({ ...editData, meaning: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14 }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>例句（一行一个）</label>
              <textarea value={editData.example || ''} onChange={e => setEditData({ ...editData, example: e.target.value })} rows={5} style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14, resize: 'vertical' }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>备注</label>
              <input value={editData.note || ''} onChange={e => setEditData({ ...editData, note: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14 }} />
            </div>
            <button onClick={handleUpdate} data-hover style={{ padding: '10px 20px', backgroundColor: '#E85A4F', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, marginTop: 4 }}>保存</button>
          </div>
        </div>
      ) : (
        <>
          {/* Word Header */}
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 48, fontWeight: 700, color: '#2D2926', marginBottom: 8 }}>{word.word}</h1>
            <button
              onClick={async () => {
                try {
                  const result = await window.dictAPI.playAudio({ word: word.word })
                  if (result.success) {
                    if (result.audioData) {
                      const audio = new Audio(result.audioData)
                      await audio.play()
                      return
                    } else if (result.audioPath) {
                      const audio = new Audio('file://' + result.audioPath)
                      await audio.play()
                      return
                    }
                  }
                } catch (e) {
                  // Fallback to TTS
                }
                
                if ('speechSynthesis' in window) {
                  const u = new SpeechSynthesisUtterance(word.word)
                  u.lang = 'en-US'
                  window.speechSynthesis.speak(u)
                }
              }}
              style={{ background: 'transparent', border: '1px solid rgba(45,41,38,0.15)', borderRadius: 20, padding: '6px 16px', fontSize: 13, color: '#2D2926', marginBottom: 8 }}
            >
              🔊 单词发音
            </button>
            {word.wordbookName && (
              <div><span style={{ fontSize: 11, color: 'rgba(45,41,38,0.4)', letterSpacing: '1px', textTransform: 'uppercase' }}>{word.wordbookName}</span></div>
            )}
          </div>

          {/* Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {word.meaning && (
              <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '20px 24px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <BookOpen size={16} color="#E85A4F" />
                  <span style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', fontWeight: 500 }}>释义</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {word.meaning.split(/\n|(?:;\s+)/).filter(s => s.trim()).map((sense, i) => (
                    <p key={i} style={{ fontSize: 16, color: '#2D2926', lineHeight: 1.6, margin: 0 }}>{sense.trim()}</p>
                  ))}
                </div>
              </div>
            )}
            {displayExamples.length > 0 && (
              <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '20px 24px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <TrendingUp size={16} color="#E85A4F" />
                  <span style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', fontWeight: 500 }}>例句</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {displayExamples.slice(0, 3).map((example, i) => (
                    <p key={i} style={{ fontSize: 15, color: 'rgba(45,41,38,0.7)', fontStyle: 'italic', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line' }}>&ldquo;{example}&rdquo;</p>
                  ))}
                </div>
              </div>
            )}
            {word.note && (
              <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '20px 24px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <AlertCircle size={16} color="#E85A4F" />
                  <span style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', fontWeight: 500 }}>备注</span>
                </div>
                <p style={{ fontSize: 14, color: 'rgba(45,41,38,0.6)' }}>{word.note}</p>
              </div>
            )}

            {/* Stats */}
            <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '20px 24px', boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>学习统计</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.45)', marginBottom: 4 }}>复习次数</div>
                  <div style={{ fontSize: 22, fontWeight: 600, fontFamily: '"Playfair Display", serif' }}>{word.reviewCount}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.45)', marginBottom: 4 }}>熟悉度</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 6, backgroundColor: 'rgba(45,41,38,0.06)', borderRadius: 3 }}>
                      <div style={{ height: '100%', width: `${word.familiarity}%`, backgroundColor: '#E85A4F', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{Math.round(word.familiarity)}%</span>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'rgba(45,41,38,0.45)', marginBottom: 4 }}>下次复习</div>
                  <div style={{ fontSize: 13, color: '#2D2926' }}>
                    {word.nextReview ? new Date(word.nextReview).toLocaleDateString('zh-CN') : '随时'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
