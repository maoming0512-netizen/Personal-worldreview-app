import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Save, Plus, ArrowLeft, BookOpen, Search, Volume2, Check } from 'lucide-react'
import type { Wordbook, DictEntry, DictDefinition } from '../types'
import { toSimplifiedChinese } from '../utils/chinese'

// 复古报刊配色
const VINTAGE = {
  bg: '#F5F0E8',
  paper: '#FFFCF8',
  text: '#1a1a1a',
  textMuted: 'rgba(26,26,26,0.5)',
  accent: '#C41E3A',
  accentLight: 'rgba(196,30,58,0.1)',
  border: '#1a1a1a',
  borderLight: 'rgba(26,26,26,0.15)',
  success: '#2D5016',
}

// 渲染结构化释义列表
function DefinitionsView({ definitions }: { definitions?: DictDefinition[] }) {
  if (!definitions || definitions.length === 0) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {definitions.map((def, idx) => (
        <div key={idx} style={{ display: 'flex', gap: 12, padding: '14px 16px', backgroundColor: 'rgba(26,26,26,0.03)', borderLeft: `3px solid ${VINTAGE.accent}` }}>
          {def.num && <span style={{ fontSize: 14, fontWeight: 700, color: VINTAGE.accent, minWidth: 24, fontFamily: '"Playfair Display", serif' }}>{def.num}.</span>}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {def.usage && <span style={{ fontSize: 10, color: VINTAGE.text, fontWeight: 600, backgroundColor: VINTAGE.accentLight, padding: '3px 10px', letterSpacing: '1px', textTransform: 'uppercase', alignSelf: 'flex-start' }}>{def.usage}</span>}
            {def.english && <span style={{ fontSize: 15, color: VINTAGE.text, lineHeight: 1.6 }}>{def.english}</span>}
            {def.chinese && <span style={{ fontSize: 14, color: 'rgba(26,26,26,0.65)', lineHeight: 1.5 }}>{toSimplifiedChinese(def.chinese)}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

// 例句展示组件
function ExamplesView({ examples }: { examples?: string[] }) {
  if (!examples || examples.length === 0) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {examples.map((ex, idx) => (
        <div key={idx} style={{ padding: '12px 16px', backgroundColor: 'rgba(26,26,26,0.02)', borderLeft: '2px solid rgba(26,26,26,0.2)' }}>
          <div style={{ fontSize: 14, color: VINTAGE.text, fontStyle: 'italic', lineHeight: 1.6, whiteSpace: 'pre-line' }}>"{toSimplifiedChinese(ex)}"</div>
        </div>
      ))}
    </div>
  )
}

async function speak(text: string) {
  try {
    const result = await window.dictAPI.playAudio({ word: text })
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
  } catch (e) { /* fallback to TTS */ }

  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    window.speechSynthesis.speak(u)
  }
}

export default function AddWordPage() {
  const navigate = useNavigate()
  const [word, setWord] = useState('')
  const [meaning, setMeaning] = useState('')
  const [example, setExample] = useState('')
  const [note, setNote] = useState('')
  const [wordbookId, setWordbookId] = useState<number | undefined>(undefined)
  const [wordbooks, setWordbooks] = useState<Wordbook[]>([])
  const [dictResults, setDictResults] = useState<DictEntry[]>([])
  const [selectedEntry, setSelectedEntry] = useState<DictEntry | null>(null)
  const [savedWords, setSavedWords] = useState<string[]>([])

  useEffect(() => {
    window.wordbookAPI.list().then(wbs => {
      setWordbooks(wbs)
      if (wbs.length > 0 && wordbookId === undefined) setWordbookId(wbs[0].id)
    })
  }, [])

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (word.trim().length >= 2) {
        try {
          const results = await window.wordAPI.searchDict({ word: word.trim() })
          setDictResults(results || [])
          if (results && results.length > 0) setSelectedEntry(results[0])
          else setSelectedEntry(null)
        } catch { 
          setDictResults([])
          setSelectedEntry(null)
        }
      } else {
        setDictResults([])
        setSelectedEntry(null)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [word])

  // 当选中词条变化时，同步释义和例句到编辑区
  useEffect(() => {
    if (selectedEntry) {
      setMeaning(selectedEntry.meaning || '')
      const limitedExamples = selectedEntry.examples?.slice(0, 5) || []
      if (limitedExamples.length > 0) {
        setExample(limitedExamples.join('\n'))
      } else if (selectedEntry.example) {
        setExample(selectedEntry.example)
      } else {
        setExample('')
      }
    }
  }, [selectedEntry])

  const handleSave = async (andContinue: boolean) => {
    const wordToSave = selectedEntry?.word || word
    const meaningToSave = meaning || selectedEntry?.meaning || ''
    if (!wordToSave.trim() || !meaningToSave.trim()) return
    try {
      const examplesToSave = example.trim() ? example.trim().split('\n').filter(s => s) : undefined
      await window.wordAPI.create({
        word: wordToSave.trim(),
        meaning: meaningToSave.trim(),
        example: example.trim(),
        examples: examplesToSave,
        note: note.trim(),
        wordbookId,
      })
      setSavedWords(prev => [...prev, wordToSave])
      if (andContinue) {
        setWord(''); setMeaning(''); setExample(''); setNote('')
        setDictResults([]); setSelectedEntry(null)
      } else navigate('/')
    } catch (e) { console.error(e) }
  }

  const applyEntry = (entry: DictEntry) => {
    setSelectedEntry(entry)
    setWord(entry.word)
    setMeaning(entry.meaning)
    const limitedExamples = entry.examples?.slice(0, 5) || []
    if (limitedExamples.length > 0) setExample(limitedExamples.join('\n'))
    else if (entry.example) setExample(entry.example)
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: VINTAGE.bg }}>
      {/* 顶部报头 */}
      <div style={{ borderBottom: '3px double ' + VINTAGE.border, padding: '12px 24px', backgroundColor: VINTAGE.bg }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <button onClick={() => navigate('/')} style={{ background: 'transparent', border: 'none', color: VINTAGE.text, padding: 8, cursor: 'pointer' }}>
              <ArrowLeft size={20} />
            </button>
            <div>
              <div style={{ fontSize: 9, color: VINTAGE.textMuted, letterSpacing: '3px', textTransform: 'uppercase' }}>The Daily Review</div>
              <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 26, fontWeight: 700, color: VINTAGE.text, letterSpacing: '1px' }}>添加单词</h1>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, color: VINTAGE.textMuted }}>目标词书</span>
            <select value={wordbookId || ''} onChange={e => setWordbookId(e.target.value ? Number(e.target.value) : undefined)}
              style={{ padding: '8px 14px', border: '2px solid ' + VINTAGE.border, fontSize: 13, backgroundColor: VINTAGE.paper, color: VINTAGE.text, outline: 'none', minWidth: 150 }}>
              <option value="">默认词书</option>
              {wordbooks.map(wb => <option key={wb.id} value={wb.id}>{wb.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* 主内容区 - 欧陆词典风格左右分栏 */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* 左侧：搜索和列表 */}
        <div style={{ width: 320, borderRight: '2px solid ' + VINTAGE.border, display: 'flex', flexDirection: 'column', backgroundColor: VINTAGE.paper }}>
          {/* 搜索框 */}
          <div style={{ padding: 16, borderBottom: '2px solid ' + VINTAGE.border }}>
            <div style={{ position: 'relative' }}>
              <input value={word} onChange={e => setWord(e.target.value)} placeholder="搜索单词..."
                style={{ width: '100%', padding: '12px 40px 12px 14px', border: '2px solid ' + VINTAGE.border, fontSize: 15, backgroundColor: VINTAGE.paper, color: VINTAGE.text, outline: 'none' }} />
              <Search size={18} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: VINTAGE.textMuted }} />
            </div>
          </div>

          {/* 搜索结果列表 */}
          <div style={{ flex: 1, overflow: 'auto' }}>
            {dictResults.length === 0 && word.trim().length >= 2 && (
              <div style={{ padding: 40, textAlign: 'center', color: VINTAGE.textMuted }}>
                <div style={{ fontSize: 13 }}>未找到相关单词</div>
              </div>
            )}
            {dictResults.map((entry, idx) => {
              const isSelected = selectedEntry?.word === entry.word
              const isSaved = savedWords.includes(entry.word)
              const examples = entry.examples || (entry.example ? [entry.example] : [])
              return (
                <div key={idx} onClick={() => applyEntry(entry)}
                  style={{ padding: '14px 16px', borderBottom: '1px solid ' + VINTAGE.borderLight, cursor: 'pointer', backgroundColor: isSelected ? VINTAGE.bg : 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 16, fontWeight: 600, color: VINTAGE.text, fontFamily: '"Playfair Display", serif' }}>{entry.word}</span>
                      {isSaved && <Check size={14} color={VINTAGE.success} />}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {entry.source && <span style={{ fontSize: 9, color: VINTAGE.textMuted, backgroundColor: 'rgba(26,26,26,0.06)', padding: '2px 6px', borderRadius: 3 }}>{entry.source}</span>}
                      {entry.pos && <span style={{ fontSize: 10, color: VINTAGE.accent, textTransform: 'uppercase', letterSpacing: '1px' }}>{entry.pos}</span>}
                    </div>
                  </div>
                  {entry.phonetic && <div style={{ fontSize: 12, color: VINTAGE.textMuted, marginBottom: 6, fontFamily: 'monospace' }}>{entry.phonetic}</div>}
                  <div style={{ fontSize: 13, color: 'rgba(26,26,26,0.7)', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{toSimplifiedChinese(entry.meaning)}</div>
                  {examples.length > 0 && <div style={{ fontSize: 11, color: VINTAGE.textMuted, marginTop: 6, fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{toSimplifiedChinese(examples[0])}</div>}
                </div>
              )
            })}
          </div>
        </div>

        {/* 右侧：单词详情 */}
        <div style={{ flex: 1, overflow: 'auto', padding: '24px 32px' }}>
          {selectedEntry ? (
            <div style={{ maxWidth: 800 }}>
              {/* 单词标题区 */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, paddingBottom: 20, borderBottom: '2px solid ' + VINTAGE.border }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                    <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: 42, fontWeight: 700, color: VINTAGE.text, letterSpacing: '1px' }}>{selectedEntry.word}</h2>
                    <button onClick={() => speak(selectedEntry.word)} style={{ background: 'transparent', border: '2px solid ' + VINTAGE.borderLight, padding: '8px 12px', cursor: 'pointer' }}>
                      <Volume2 size={18} color={VINTAGE.text} />
                    </button>
                  </div>
                  {selectedEntry.phonetic && <div style={{ fontSize: 18, color: VINTAGE.textMuted, fontFamily: 'monospace' }}>{selectedEntry.phonetic}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selectedEntry.pos && <span style={{ fontSize: 12, color: VINTAGE.accent, border: '1px solid ' + VINTAGE.accent, padding: '4px 12px', textTransform: 'uppercase', letterSpacing: '1px' }}>{selectedEntry.pos}</span>}
                  {selectedEntry.tags?.slice(0, 3).map((tag, i) => <span key={i} style={{ fontSize: 11, color: VINTAGE.textMuted, backgroundColor: 'rgba(26,26,26,0.06)', padding: '4px 10px' }}>{tag}</span>)}
                </div>
              </div>

              {/* 释义区 */}
              <div style={{ marginBottom: 28 }}>
                <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 14, fontWeight: 600 }}>Definitions · 释义</div>
                {selectedEntry.definitions && selectedEntry.definitions.length > 0 ? (
                  <DefinitionsView definitions={selectedEntry.definitions} />
                ) : (
                  <div style={{ padding: '14px 16px', backgroundColor: 'rgba(26,26,26,0.03)', borderLeft: `3px solid ${VINTAGE.accent}` }}>
                    <div style={{ fontSize: 15, color: VINTAGE.text, lineHeight: 1.6 }}>{toSimplifiedChinese(selectedEntry.meaning)}</div>
                  </div>
                )}
              </div>

              {/* 例句区 */}
              {(selectedEntry.examples?.length || selectedEntry.example) ? (
                <div style={{ marginBottom: 28 }}>
                  <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 14, fontWeight: 600 }}>Examples · 例句</div>
                  <ExamplesView examples={selectedEntry.examples || (selectedEntry.example ? [selectedEntry.example] : [])} />
                </div>
              ) : null}

              {/* 词典原文（用 iframe 隔离渲染，确保词典 CSS 完全生效） */}
              {selectedEntry.html && (
                <div style={{ marginBottom: 28 }}>
                  <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 14, fontWeight: 600 }}>Dictionary · 词典原文</div>
                  <iframe
                    srcDoc={`<style>html,body{background:${VINTAGE.paper}!important;}</style>${selectedEntry.html}`}
                    style={{
                      width: '100%',
                      height: 420,
                      border: '1px solid ' + VINTAGE.borderLight,
                      backgroundColor: VINTAGE.paper,
                    }}
                    title="dictionary-content"
                  />
                </div>
              )}

              {/* 编辑区 */}
              <div style={{ border: '2px solid ' + VINTAGE.border, padding: 20, backgroundColor: VINTAGE.paper }}>
                <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 16, fontWeight: 600 }}>Edit · 编辑保存</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label style={{ fontSize: 11, color: VINTAGE.textMuted, marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: '1px' }}>释义</label>
                    <div style={{ width: '100%', padding: '12px 14px', border: '2px solid ' + VINTAGE.borderLight, fontSize: 14, backgroundColor: 'rgba(26,26,26,0.02)', color: VINTAGE.text, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {meaning || '无'}
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: VINTAGE.textMuted, marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: '1px' }}>例句</label>
                    <div style={{ width: '100%', padding: '12px 14px', border: '2px solid ' + VINTAGE.borderLight, fontSize: 14, backgroundColor: 'rgba(26,26,26,0.02)', color: VINTAGE.text, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {example || '无'}
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: VINTAGE.textMuted, marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: '1px' }}>备注（可选）</label>
                    <input value={note} onChange={e => setNote(e.target.value)}
                      style={{ width: '100%', padding: '12px 14px', border: '2px solid ' + VINTAGE.borderLight, fontSize: 14, backgroundColor: VINTAGE.paper, color: VINTAGE.text, outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    <button onClick={() => handleSave(true)} disabled={!word.trim() || !meaning.trim()}
                      style={{ flex: 1, padding: '14px 20px', backgroundColor: VINTAGE.accent, color: '#fff', border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', letterSpacing: '1px', textTransform: 'uppercase', opacity: !word.trim() || !meaning.trim() ? 0.5 : 1 }}>
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Plus size={16} />保存并继续</span>
                    </button>
                    <button onClick={() => handleSave(false)} disabled={!word.trim() || !meaning.trim()}
                      style={{ flex: 1, padding: '14px 20px', backgroundColor: VINTAGE.text, color: VINTAGE.bg, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', letterSpacing: '1px', textTransform: 'uppercase', opacity: !word.trim() || !meaning.trim() ? 0.5 : 1 }}>
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Save size={16} />保存并返回</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: VINTAGE.textMuted }}>
              <BookOpen size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
              <div style={{ fontSize: 14 }}>在左侧搜索单词查看详情</div>
              <div style={{ fontSize: 12, marginTop: 8, opacity: 0.7 }}>Search for a word to view details</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
