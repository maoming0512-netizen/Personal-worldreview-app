import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, ArrowLeft, FileText, CheckCircle } from 'lucide-react'
import { parseCSV, parseJSON, parsePlainText } from '../utils/parsers'
import type { ImportWord, Wordbook } from '../types'

export default function ImportPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'paste' | 'csv' | 'json'>('paste')
  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [wordbookId, setWordbookId] = useState<number | undefined>(undefined)
  const [wordbooks, setWordbooks] = useState<Wordbook[]>([])
  const [preview, setPreview] = useState<ImportWord[]>([])
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null)
  const [dictLookup, setDictLookup] = useState<Record<string, { meaning: string; examples: string[] }>>({})

  useEffect(() => {
    window.wordbookAPI.list().then(wbs => {
      setWordbooks(wbs)
      if (wbs.length > 0 && wordbookId === undefined) {
        setWordbookId(wbs[0].id)
      }
    })
  }, [])

  useEffect(() => {
    if (!content) { setPreview([]); setDictLookup({}); return }
    let words: ImportWord[] = []
    if (activeTab === 'csv') words = parseCSV(content)
    else if (activeTab === 'json') words = parseJSON(content)
    else words = parsePlainText(content)
    const previewWords = words.slice(0, 10)
    setPreview(previewWords)
    setDictLookup({})

    // Auto-lookup dictionary for words missing meaning or example
    const missing = previewWords.filter(w => w.word && (!w.meaning || !w.example))
    if (missing.length === 0) return

    let cancelled = false
    Promise.all(
      missing.map(async (w) => {
        try {
          const results = await window.wordAPI.searchDict({ word: w.word })
          if (results && results.length > 0) {
            const first = results[0]
            const exs = first.examples && first.examples.length > 0 ? first.examples : (first.example ? [first.example] : [])
            return { word: w.word, meaning: first.meaning || '', examples: exs.slice(0, 3) }
          }
        } catch {}
        return null
      })
    ).then(results => {
      if (cancelled) return
      const lookup: Record<string, { meaning: string; examples: string[] }> = {}
      results.forEach(r => { if (r) lookup[r.word] = { meaning: r.meaning, examples: r.examples } })
      setDictLookup(lookup)
    })

    return () => { cancelled = true }
  }, [content, activeTab])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    const reader = new FileReader()
    reader.onload = ev => setContent(ev.target?.result as string || '')
    reader.readAsText(f)
  }

  const handleImport = async () => {
    let words: ImportWord[] = []
    if (activeTab === 'csv') words = parseCSV(content)
    else if (activeTab === 'json') words = parseJSON(content)
    else words = parsePlainText(content)

    if (words.length === 0) return
    try {
      const res = await window.wordAPI.import({ words, wordbookId })
      setResult(res)
      setContent('')
      setFile(null)
    } catch (e) { console.error(e) }
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <button onClick={() => navigate('/')} data-hover style={{ background: 'transparent', border: 'none', color: '#2D2926', padding: 8 }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 26, fontWeight: 600, color: '#2D2926' }}>批量导入</h1>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
        {([['paste', '粘贴文本'], ['csv', 'CSV文件'], ['json', 'JSON文件']] as const).map(([t, label]) => (
          <button key={t} onClick={() => { setActiveTab(t); setContent(''); setFile(null) }} data-hover style={{
            padding: '10px 20px', borderRadius: 10, border: 'none', fontSize: 13, fontWeight: 500,
            backgroundColor: activeTab === t ? '#2D2926' : 'transparent', color: activeTab === t ? '#FAF8F5' : 'rgba(45,41,38,0.5)',
          }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ backgroundColor: '#fff', borderRadius: 16, padding: 28, boxShadow: '0 1px 3px rgba(45,41,38,0.06)' }}>
        {/* Target wordbook */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block', fontWeight: 500 }}>目标词书</label>
          <select
            value={wordbookId || ''}
            onChange={e => setWordbookId(e.target.value ? Number(e.target.value) : undefined)}
            style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(45,41,38,0.12)', fontSize: 14, backgroundColor: '#fff' }}
          >
            <option value="">默认词书</option>
            {wordbooks.map(wb => <option key={wb.id} value={wb.id}>{wb.name}</option>)}
          </select>
        </div>

        {/* Input area */}
        {activeTab === 'paste' && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>
              每行一词，格式：word, meaning, example, note
            </label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={`apple, 苹果, I eat an apple every day., 水果\nbook, 书, I read a book., 学习`}
              rows={10}
              style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid rgba(45,41,38,0.12)', fontSize: 13, fontFamily: 'monospace', resize: 'vertical' }}
            />
          </div>
        )}

        {activeTab === 'csv' && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>
              上传CSV文件（支持 word, meaning, example, note 表头）
            </label>
            <div style={{ border: '2px dashed rgba(45,41,38,0.12)', borderRadius: 10, padding: 32, textAlign: 'center' }}>
              <input type="file" accept=".csv" onChange={handleFileSelect} style={{ display: 'none' }} id="csv-input" />
              <label htmlFor="csv-input" data-hover style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <Upload size={24} color="rgba(45,41,38,0.3)" />
                <span style={{ fontSize: 13, color: 'rgba(45,41,38,0.5)' }}>
                  {file ? file.name : '点击选择CSV文件'}
                </span>
              </label>
            </div>
            {content && (
              <textarea value={content} onChange={e => setContent(e.target.value)} rows={6} readOnly={!file}
                style={{ width: '100%', marginTop: 12, padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(45,41,38,0.12)', fontSize: 12, fontFamily: 'monospace' }}
              />
            )}
          </div>
        )}

        {activeTab === 'json' && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'rgba(45,41,38,0.5)', marginBottom: 6, display: 'block' }}>
              {'上传JSON文件（格式：[{"word":"...","meaning":"..."}]）'}
            </label>
            <div style={{ border: '2px dashed rgba(45,41,38,0.12)', borderRadius: 10, padding: 32, textAlign: 'center' }}>
              <input type="file" accept=".json" onChange={handleFileSelect} style={{ display: 'none' }} id="json-input" />
              <label htmlFor="json-input" data-hover style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <Upload size={24} color="rgba(45,41,38,0.3)" />
                <span style={{ fontSize: 13, color: 'rgba(45,41,38,0.5)' }}>
                  {file ? file.name : '点击选择JSON文件'}
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Preview */}
        {preview.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>预览（前{preview.length}条）</h3>
            <div style={{ backgroundColor: 'rgba(45,41,38,0.02)', borderRadius: 8, padding: '12px 16px', fontSize: 12 }}>
              {preview.map((w, i) => {
                const lookup = dictLookup[w.word]
                const displayMeaning = w.meaning || lookup?.meaning || ''
                const displayExample = w.example || lookup?.examples?.join('; ') || ''
                return (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, padding: '6px 0', borderBottom: i < preview.length - 1 ? '1px solid rgba(45,41,38,0.06)' : 'none' }}>
                    <span style={{ fontWeight: 500 }}>{w.word}</span>
                    <span style={{ opacity: 0.7 }}>{displayMeaning}</span>
                    <span style={{ opacity: 0.5 }}>{displayExample}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Import button */}
        <button
          onClick={handleImport}
          disabled={!content.trim()}
          data-hover
          style={{
            width: '100%', padding: '14px', backgroundColor: '#2D2926', color: '#FAF8F5',
            border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500,
            opacity: !content.trim() ? 0.5 : 1,
          }}
        >
          开始导入
        </button>

        {/* Result */}
        {result && (
          <div style={{ marginTop: 16, padding: '14px 18px', backgroundColor: 'rgba(76,175,80,0.08)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle size={18} color="#4CAF50" />
            <span style={{ fontSize: 13, color: '#4CAF50' }}>
              成功导入 {result.imported} 条，跳过 {result.skipped} 条（重复）
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
