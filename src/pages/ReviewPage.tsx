import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { RotateCw, Eye, SkipForward, Award, Brain, BookOpen, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Word, Rating, ReviewMode, DictEntry, DictDefinition } from '../types'
import { toSimplifiedChinese } from '../utils/chinese'

// 记忆曲线可视化组件 - 复古报刊风格
function MemoryCurve({ data }: { data: { stage: string; label: string; count: number; color: string }[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0)
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 200)
    return () => clearTimeout(timer)
  }, [])

  if (total === 0) return null

  const order = ['today', 'tomorrow', 'thisWeek', 'thisMonth', 'later', 'mastered']
  const sortedData = order
    .map(stage => data.find(d => d.stage === stage))
    .filter(Boolean) as typeof data

  const maxCount = Math.max(...sortedData.map(d => d.count))

  const vintageColors: Record<string, string> = {
    today: '#C41E3A',
    tomorrow: '#D4A574',
    thisWeek: '#4A6741',
    thisMonth: '#8B7355',
    later: '#6B6B6B',
    mastered: '#2D5016',
  }

  return (
    <div style={{
      backgroundColor: '#F5F0E8',
      border: '3px double #1a1a1a',
      padding: '28px',
      position: 'relative',
    }}>
      {/* 报纸角装饰 */}
      <div style={{
        position: 'absolute',
        top: 8, left: 8, right: 8, bottom: 8,
        border: '1px solid rgba(26,26,26,0.15)',
        pointerEvents: 'none',
      }} />

      <div style={{
        textAlign: 'center',
        paddingBottom: 16,
        borderBottom: '2px solid #1a1a1a',
        marginBottom: 20,
      }}>
        <div style={{
          fontSize: 10,
          color: 'rgba(26,26,26,0.5)',
          letterSpacing: '3px',
          textTransform: 'uppercase',
          marginBottom: 6,
        }}>
          The Daily Review
        </div>
        <div style={{
          fontFamily: '"Playfair Display", "Times New Roman", serif',
          fontSize: 22,
          fontWeight: 700,
          color: '#1a1a1a',
          letterSpacing: '2px',
        }}>
          MEMORY CURVE
        </div>
        <div style={{
          fontSize: 11,
          color: 'rgba(26,26,26,0.5)',
          marginTop: 4,
          letterSpacing: '1px',
        }}>
          共 {total} 词在记忆中
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {sortedData.map((item, index) => {
          const percentage = maxCount > 0 ? (item.count / maxCount) * 100 : 0
          return (
            <div key={item.stage} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 60,
                fontSize: 11,
                color: '#1a1a1a',
                fontWeight: 500,
                textAlign: 'right',
              }}>
                {item.label}
              </div>
              <div style={{ flex: 1, position: 'relative', height: 20 }}>
                <div style={{
                  position: 'absolute',
                  top: 0, left: 0, right: 0, bottom: 0,
                  backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(26,26,26,0.06) 39px, rgba(26,26,26,0.06) 40px)',
                }} />
                <div style={{
                  height: '100%',
                  backgroundColor: 'rgba(26,26,26,0.06)',
                  position: 'relative',
                }}>
                  <div
                    style={{
                      height: '100%',
                      width: animated ? `${percentage}%` : '0%',
                      backgroundColor: vintageColors[item.stage] || '#1a1a1a',
                      transition: `width 0.8s cubic-bezier(0.4, 0, 0.2, 1) ${index * 80}ms`,
                    }}
                  />
                </div>
              </div>
              <div style={{
                width: 32,
                fontSize: 14,
                fontWeight: 700,
                color: '#1a1a1a',
                textAlign: 'right',
                fontFamily: '"Playfair Display", serif',
              }}>
                {item.count}
              </div>
            </div>
          )
        })}
      </div>

      <div style={{
        marginTop: 20,
        paddingTop: 16,
        borderTop: '1px solid rgba(26,26,26,0.2)',
        display: 'flex',
        justifyContent: 'space-around',
      }}>
        {[
          { label: '今日', value: data.find(d => d.stage === 'today')?.count || 0 },
          { label: '已掌握', value: data.find(d => d.stage === 'mastered')?.count || 0 },
          { label: '掌握率', value: `${Math.round(((data.find(d => d.stage === 'mastered')?.count || 0) / total) * 100)}%` },
        ].map((stat, idx) => (
          <div key={idx} style={{ textAlign: 'center' }}>
            <div style={{
              fontFamily: '"Playfair Display", serif',
              fontSize: 24,
              fontWeight: 700,
              color: '#1a1a1a',
            }}>
              {stat.value}
            </div>
            <div style={{
              fontSize: 9,
              color: 'rgba(26,26,26,0.5)',
              marginTop: 2,
              letterSpacing: '1px',
              textTransform: 'uppercase',
            }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const ratingConfig = [
  { value: 1 as Rating, label: '不会', color: '#8B4513', days: '1天后' },
  { value: 2 as Rating, label: '模糊', color: '#B8860B', days: '3天后' },
  { value: 3 as Rating, label: '掌握', color: '#2D5016', days: 'SM-2' },
  { value: 4 as Rating, label: '很熟', color: '#1a1a1a', days: '延长' },
]

const MODES: ReviewMode[] = ['flashcard', 'spelling', 'sentence']

export default function ReviewPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const drill = (location.state as any)?.drill as boolean | undefined
  const drillWordbookId = (location.state as any)?.wordbookId as number | undefined

  const [words, setWords] = useState<Word[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [mode, setMode] = useState<ReviewMode>('flashcard')
  const [completedModes, setCompletedModes] = useState<Set<ReviewMode>>(new Set())
  const [results, setResults] = useState<Array<{ word: Word; rating: Rating }>>([])
  const [loading, setLoading] = useState(true)
  const [spellingInput, setSpellingInput] = useState('')
  const [spellingResult, setSpellingResult] = useState<'correct' | 'wrong' | null>(null)
  const [sentenceExample, setSentenceExample] = useState<{ en: string; cn: string; blank: string } | null>(null)
  const [sentenceInput, setSentenceInput] = useState('')
  const [sentenceResult, setSentenceResult] = useState<'correct' | 'wrong' | null>(null)
  const [dictEntry, setDictEntry] = useState<DictEntry | null>(null)
  const [memoryData, setMemoryData] = useState<{ stage: string; label: string; count: number; color: string }[]>([])
  const [totalWords, setTotalWords] = useState(0)

  const currentWord = words[currentIndex]

  useEffect(() => { loadWords() }, [])

  useEffect(() => {
    if (!loading && words.length === 0) {
      window.reviewAPI.memoryDistribution()
        .then(data => setMemoryData(data || []))
        .catch(() => setMemoryData([]))
    }
  }, [loading, words.length])

  useEffect(() => {
    if (currentWord) {
      window.wordAPI.searchDict({ word: currentWord.word }).then(results => {
        if (results && results.length > 0) setDictEntry(results[0])
        else setDictEntry(null)
      })
    } else setDictEntry(null)
  }, [currentWord])

  useEffect(() => {
    if (mode === 'sentence' && currentWord) {
      const ex = getSentenceExample(currentWord)
      setSentenceExample(ex)
      if (!ex) moveToNext('sentence', 3).catch(e => console.error(e))
    } else setSentenceExample(null)
  }, [mode, currentIndex])

  const loadWords = async () => {
    try {
      // Fetch total word count to distinguish new user vs. all reviewed
      const allWords = await window.wordAPI.list()
      setTotalWords(allWords?.length || 0)

      if (drill && drillWordbookId) {
        const ws = await window.wordAPI.list({ wordbookId: drillWordbookId, limit: 50, sort: 'created_at' })
        setWords(ws || [])
      } else {
        const due = await window.reviewAPI.getDue({ limit: 20 })
        setWords(due || [])
      }
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const getSentenceExample = (word: Word): { en: string; cn: string; blank: string } | null => {
    const examples = Array.isArray(word?.examples) ? word.examples : ((word as any)?.example ? [(word as any).example] : [])
    if (examples.length === 0) return null

    const wordLower = word.word.toLowerCase()
    const wordBoundaryRegex = new RegExp('\\b' + wordLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*\\b', 'i')

    // 找到一个包含目标单词的例句
    let targetExample = ''
    let blankWord = word.word

    for (const ex of examples) {
      const match = ex.match(wordBoundaryRegex)
      if (match) {
        targetExample = ex
        blankWord = match[0]
        break
      }
    }

    if (!targetExample) return null

    // 分离英文和中文
    const segments: Array<{ type: 'en' | 'cn'; content: string }> = []
    const regex = /([a-zA-Z][a-zA-Z\s',.!?;:"\-\(\)]*)|([\u4e00-\u9fa5][\u4e00-\u9fa5\d\uff0c\u3002\uff01\uff1f\uff1b\uff1a""''（）【】\s]*)/g
    let m
    while ((m = regex.exec(targetExample)) !== null) {
      if (m[1]) segments.push({ type: 'en', content: m[1].trim() })
      else if (m[2]) segments.push({ type: 'cn', content: m[2].trim() })
    }

    // 只取第一个英文片段（通常是一个完整句子）
    const firstEn = segments.find(s => s.type === 'en')
    if (!firstEn) return null

    // 在这个句子中只替换第一个匹配的单词
    const blankEn = firstEn.content.replace(wordBoundaryRegex, (matched) => '_'.repeat(matched.length))

    // 找对应的中文翻译
    const cnSeg = segments.find(s => s.type === 'cn')

    return { en: blankEn, cn: cnSeg?.content || '', blank: blankWord }
  }

  const moveToNext = async (currentMode: ReviewMode, rating: Rating) => {
    const newCompleted = new Set(completedModes)
    newCompleted.add(currentMode)
    setCompletedModes(newCompleted)
    const currentModeIdx = MODES.indexOf(currentMode)
    const nextModeIdx = MODES.findIndex((m, idx) => idx > currentModeIdx && !newCompleted.has(m))
    if (nextModeIdx !== -1) {
      setMode(MODES[nextModeIdx])
      setIsFlipped(false)
      setSpellingInput('')
      setSpellingResult(null)
      setSentenceInput('')
      setSentenceResult(null)
    } else {
      await moveToNextWord(rating)
    }
  }

  const moveToNextWord = async (rating: Rating) => {
    if (!drill && currentWord) {
      try {
        await window.reviewAPI.submit({ wordId: currentWord.id, rating })
      } catch (e) { console.error(e) }
    }
    const newResults = [...results, { word: currentWord!, rating }]
    setResults(newResults)
    if (currentIndex >= words.length - 1) {
      navigate('/review/result', { state: { results: newResults, total: words.length, drill, wordbookId: drillWordbookId } })
    } else {
      setCurrentIndex(prev => prev + 1)
      setCompletedModes(new Set())
      setMode('flashcard')
      setIsFlipped(false)
      setSpellingInput('')
      setSpellingResult(null)
      setSentenceExample(null)
      setSentenceInput('')
      setSentenceResult(null)
      setDictEntry(null)
    }
  }

  const handleRate = async (rating: Rating) => {
    if (!currentWord) return
    try {
      await window.dailyAPI.checkIn({ reviewedCount: 1, newMastered: rating >= 3 ? 1 : 0 })
      await moveToNext('flashcard', rating)
    } catch (e) { console.error(e) }
  }

  const handleSpellingSubmit = () => {
    if (!currentWord || !spellingInput.trim()) return
    const isCorrect = spellingInput.trim().toLowerCase() === currentWord.word.toLowerCase()
    setSpellingResult(isCorrect ? 'correct' : 'wrong')
    if (isCorrect) {
      setTimeout(() => moveToNext('spelling', 3).catch(e => console.error(e)), 800)
    }
  }

  const handleSpellingShowAnswer = () => moveToNext('spelling', 1).catch(e => console.error(e))

  const handleSentenceSubmit = () => {
    if (!currentWord || !sentenceInput.trim() || !sentenceExample) return
    const isCorrect = sentenceInput.trim().toLowerCase() === sentenceExample.blank.toLowerCase()
    setSentenceResult(isCorrect ? 'correct' : 'wrong')
    if (isCorrect) {
      setTimeout(() => moveToNext('sentence', 3).catch(e => console.error(e)), 1200)
    }
  }

  const handleSentenceShowAnswer = () => moveToNext('sentence', 1).catch(e => console.error(e))

  const speak = async (text: string) => {
    try {
      console.log(`[Speak] Trying to play audio for: ${text}`)
      const result = await window.dictAPI.playAudio({ word: text })
      console.log(`[Speak] playAudio result:`, result)
      
      if (result.success) {
        if (result.audioData) {
          console.log(`[Speak] Playing audio from base64 data`)
          const audio = new Audio(result.audioData)
          audio.onerror = (e) => console.error('[Speak] Audio playback error:', e)
          await audio.play()
          return
        } else if (result.audioPath) {
          console.log(`[Speak] Playing audio from path: ${result.audioPath}`)
          const audio = new Audio('file://' + result.audioPath)
          audio.onerror = (e) => console.error('[Speak] Audio playback error:', e)
          await audio.play()
          return
        }
      }
      console.log(`[Speak] No audio available, falling back to TTS`)
    } catch (e) {
      console.log('[Speak] Dictionary audio not available, fallback to TTS:', e)
    }
    
    if ('speechSynthesis' in window) {
      console.log(`[Speak] Using TTS for: ${text}`)
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'en-US'
      window.speechSynthesis.speak(u)
    }
  }

  const handleSkip = () => {
    if (currentIndex >= words.length - 1) {
      navigate('/review/result', { state: { results, total: words.length } })
    } else {
      setCurrentIndex(prev => prev + 1)
      setCompletedModes(new Set())
      setMode('flashcard')
      setIsFlipped(false)
      setSpellingInput('')
      setSpellingResult(null)
      setSentenceInput('')
      setSentenceResult(null)
      setSentenceExample(null)
      setDictEntry(null)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', backgroundColor: '#F5F0E8' }}>
        <div style={{ color: 'rgba(26,26,26,0.4)', fontFamily: '"Playfair Display", serif', fontSize: 16 }}>
          Loading...
        </div>
      </div>
    )
  }

  if (words.length === 0) {
    const isNewUser = totalWords === 0

    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100%',
        padding: '24px',
        gap: 24,
        backgroundColor: '#F5F0E8',
      }}>
        {/* 报纸头版风格标题 */}
        <div style={{
          textAlign: 'center',
          padding: '20px 60px',
          border: '3px double #1a1a1a',
          backgroundColor: '#fff',
          position: 'relative',
        }}>
          <div style={{
            position: 'absolute',
            top: -12,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#F5F0E8',
            padding: '0 20px',
            fontSize: 10,
            letterSpacing: '4px',
            color: 'rgba(26,26,26,0.5)',
          }}>
            THE DAILY REVIEW
          </div>
          <h1 style={{
            fontFamily: '"Playfair Display", "Times New Roman", serif',
            fontSize: 48,
            color: '#1a1a1a',
            marginBottom: 8,
            fontWeight: 700,
            letterSpacing: '4px',
          }}>
            {isNewUser ? '准备开始复习' : '今日任务完成'}
          </h1>
          <div style={{
            fontSize: 13,
            color: '#C41E3A',
            fontStyle: 'italic',
            fontFamily: '"Playfair Display", serif',
          }}>
            {isNewUser
              ? 'No Words Yet · Start Your Journey'
              : 'All Tasks Completed · Great Job!'}
          </div>
          <div style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid rgba(26,26,26,0.2)',
            fontSize: 11,
            color: 'rgba(26,26,26,0.5)',
            letterSpacing: '2px',
          }}>
            {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
          </div>
        </div>

        {/* 核心提示语 */}
        <div style={{
          textAlign: 'center',
          maxWidth: 480,
          padding: '20px 32px',
          backgroundColor: '#fff',
          border: '2px solid #1a1a1a',
        }}>
          <div style={{
            fontFamily: '"Playfair Display", serif',
            fontSize: 20,
            color: '#1a1a1a',
            marginBottom: 8,
            fontWeight: 600,
          }}>
            {isNewUser ? '目前还没有需要复习的单词' : '今日所有单词已复习完毕'}
          </div>
          <div style={{
            fontSize: 13,
            color: 'rgba(26,26,26,0.6)',
            lineHeight: 1.6,
          }}>
            {isNewUser
              ? '你还没有添加任何单词到词库中。先添加一些单词，系统会根据记忆曲线自动安排复习计划。'
              : '根据 SM-2 记忆算法，今天没有更多需要复习的单词了。你可以去添加新单词，或查看学习统计。'}
          </div>
        </div>

        {/* 记忆曲线 - 仅非新用户显示 */}
        {!isNewUser && (
          <div style={{ width: '100%', maxWidth: 700 }}>
            <MemoryCurve data={memoryData} />
          </div>
        )}

        {/* 操作按钮 */}
        <div style={{ display: 'flex', gap: 16 }}>
          <button
            onClick={() => navigate('/add')}
            style={{
              padding: '14px 32px',
              backgroundColor: '#1a1a1a',
              color: '#F5F0E8',
              border: '2px solid #1a1a1a',
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              letterSpacing: '2px',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            <BookOpen size={16} />
            {isNewUser ? '去添加单词' : '添加新单词'}
          </button>
          {isNewUser ? (
            <button
              onClick={() => navigate('/import')}
              style={{
                padding: '14px 32px',
                backgroundColor: 'transparent',
                color: '#1a1a1a',
                border: '2px solid #1a1a1a',
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              <TrendingUp size={16} />
              批量导入
            </button>
          ) : (
            <button
              onClick={() => navigate('/stats')}
              style={{
                padding: '14px 32px',
                backgroundColor: 'transparent',
                color: '#1a1a1a',
                border: '2px solid #1a1a1a',
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              <TrendingUp size={16} />
              学习统计
            </button>
          )}
        </div>
      </div>
    )
  }

  const progress = ((currentIndex) / words.length) * 100

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: '#F5F0E8' }}>
      {/* 顶部报纸头 - 更紧凑 */}
      <div style={{
        borderBottom: '3px double #1a1a1a',
        padding: '12px 24px',
        backgroundColor: '#F5F0E8',
      }}>
        <div style={{ maxWidth: 1600, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* 左侧：报纸标题 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div>
              <div style={{
                fontSize: 9,
                color: 'rgba(26,26,26,0.5)',
                letterSpacing: '3px',
                textTransform: 'uppercase',
              }}>
                The Daily Review
              </div>
              <h1 style={{
                fontFamily: '"Playfair Display", "Times New Roman", serif',
                fontSize: 28,
                fontWeight: 700,
                color: '#1a1a1a',
                letterSpacing: '2px',
              }}>
                今日复习
              </h1>
            </div>
            <div style={{
              padding: '4px 12px',
              borderLeft: '2px solid #1a1a1a',
              borderRight: '2px solid #1a1a1a',
              fontSize: 11,
              letterSpacing: '1px',
              color: 'rgba(26,26,26,0.6)',
            }}>
              {new Date().toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>

          {/* 右侧：进度统计 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 9, color: 'rgba(26,26,26,0.5)', letterSpacing: '1px', textTransform: 'uppercase' }}>
                  Current
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', fontFamily: '"Playfair Display", serif' }}>
                  {currentIndex + 1}
                </div>
              </div>
              <div style={{ width: 1, height: 32, backgroundColor: 'rgba(26,26,26,0.15)' }} />
              <div>
                <div style={{ fontSize: 9, color: 'rgba(26,26,26,0.5)', letterSpacing: '1px', textTransform: 'uppercase' }}>
                  Total
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', fontFamily: '"Playfair Display", serif' }}>
                  {words.length}
                </div>
              </div>
            </div>
            
            {/* 进度条 */}
            <div style={{ width: 120 }}>
              <div style={{ 
                height: 6, 
                backgroundColor: 'rgba(26,26,26,0.08)',
                border: '1px solid rgba(26,26,26,0.1)',
              }}>
                <div style={{ 
                  height: '100%', 
                  width: `${progress}%`, 
                  backgroundColor: '#C41E3A',
                  transition: 'width 0.3s ease' 
                }} />
              </div>
              <div style={{ 
                fontSize: 10, 
                color: 'rgba(26,26,26,0.5)', 
                marginTop: 4,
                textAlign: 'right',
                fontFamily: '"Playfair Display", serif',
              }}>
                {Math.round(progress)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 主要内容区 - 更大屏占比 */}
      <div style={{ flex: 1, padding: '16px 24px', overflow: 'auto' }}>
        <div style={{ maxWidth: 1600, margin: '0 auto', display: 'flex', gap: 20 }}>

          {/* 左侧：模式切换 - 更窄 */}
          <div style={{ width: 160, flexShrink: 0 }}>
            <div style={{
              border: '2px solid #1a1a1a',
              backgroundColor: '#fff',
            }}>
              <div style={{
                padding: '12px',
                borderBottom: '2px solid #1a1a1a',
                backgroundColor: '#1a1a1a',
              }}>
                <div style={{
                  fontSize: 10,
                  color: '#F5F0E8',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  fontWeight: 600,
                }}>
                  练习模式
                </div>
              </div>
              {(['flashcard', 'spelling', 'sentence'] as const).map((m, idx) => {
                const isCompleted = completedModes.has(m)
                const isActive = mode === m
                const labels: Record<string, string> = { flashcard: '闪卡', spelling: '拼写', sentence: '造句' }
                const icons: Record<string, string> = { flashcard: '🃏', spelling: '✎', sentence: '☰' }
                return (
                  <button
                    key={m}
                    onClick={() => {
                      setMode(m)
                      if (m === 'sentence' && currentWord && !sentenceExample) {
                        const ex = getSentenceExample(currentWord)
                        if (ex) setSentenceExample(ex)
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '14px 12px',
                      border: 'none',
                      borderBottom: idx < 2 ? '1px solid rgba(26,26,26,0.1)' : 'none',
                      backgroundColor: isActive ? '#F5F0E8' : '#fff',
                      fontSize: 13,
                      fontWeight: isActive ? 600 : 500,
                      color: '#1a1a1a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      textAlign: 'left',
                      opacity: isCompleted ? 0.6 : 1,
                    }}
                  >
                    <span style={{ color: '#1a1a1a' }}>{icons[m]} {labels[m]}</span>
                    {isCompleted && <span style={{ color: '#2D5016', fontSize: 12, fontWeight: 700 }}>✓</span>}
                  </button>
                )
              })}
            </div>

            {/* 跳过按钮 */}
            <button
              onClick={handleSkip}
              style={{
                width: '100%',
                marginTop: 12,
                padding: '12px',
                backgroundColor: 'transparent',
                border: '2px solid rgba(26,26,26,0.2)',
                fontSize: 11,
                color: 'rgba(26,26,26,0.6)',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <SkipForward size={12} />
              跳过
            </button>
          </div>

          {/* 中间：主要内容 - 更大 */}
          <div style={{ flex: 1, minWidth: 400 }}>
            {mode === 'flashcard' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* 闪卡 - 更大更紧凑 */}
                <div
                  onClick={() => setIsFlipped(!isFlipped)}
                  style={{
                    border: '3px solid #1a1a1a',
                    backgroundColor: isFlipped ? '#fff' : '#F5F0E8',
                    minHeight: 'calc(100vh - 280px)',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '32px 40px',
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  {!isFlipped ? (
                    // 正面 - 复古米色背景
                    <>
                      <div style={{
                        position: 'absolute',
                        top: 16,
                        right: 20,
                        fontSize: 10,
                        color: 'rgba(26,26,26,0.35)',
                        letterSpacing: '2px',
                      }}>
                        CLICK TO FLIP
                      </div>
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{
                          fontFamily: '"Playfair Display", "Times New Roman", serif',
                          fontSize: 72,
                          fontWeight: 700,
                          color: '#1a1a1a',
                          letterSpacing: '3px',
                          marginBottom: 20,
                        }}>
                          {currentWord?.word}
                        </div>
                        {dictEntry?.phonetic && (
                          <div style={{
                            fontSize: 20,
                            color: 'rgba(26,26,26,0.6)',
                            fontFamily: 'monospace',
                            marginBottom: 16,
                          }}>
                            {dictEntry.phonetic}
                          </div>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); speak(currentWord?.word || '') }}
                          style={{
                            background: 'transparent',
                            border: '2px solid rgba(26,26,26,0.2)',
                            padding: '12px 28px',
                            color: 'rgba(26,26,26,0.7)',
                            fontSize: 12,
                            letterSpacing: '2px',
                            cursor: 'pointer',
                            textTransform: 'uppercase',
                          }}
                        >
                          🔊 单词发音
                        </button>
                      </div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        color: 'rgba(26,26,26,0.4)',
                        fontSize: 11,
                        letterSpacing: '1px',
                      }}>
                        <RotateCw size={12} />
                        点击翻转查看释义
                      </div>
                    </>
                  ) : (
                    // 背面 - 更多内容，更充分利用空间
                    <>
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        marginBottom: 24,
                        paddingBottom: 16,
                        borderBottom: '2px solid #1a1a1a',
                      }}>
                        <div>
                          <div style={{
                            fontFamily: '"Playfair Display", serif',
                            fontSize: 42,
                            fontWeight: 700,
                            color: '#1a1a1a',
                            marginBottom: 6,
                          }}>
                            {currentWord?.word}
                          </div>
                          {dictEntry?.phonetic && (
                            <div style={{
                              fontSize: 16,
                              color: 'rgba(26,26,26,0.5)',
                              fontFamily: 'monospace',
                            }}>
                              {dictEntry.phonetic}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {dictEntry?.pos && (
                            <span style={{
                              fontSize: 11,
                              color: '#C41E3A',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '1px',
                              border: '1px solid #C41E3A',
                              padding: '3px 8px',
                            }}>
                              {dictEntry.pos}
                            </span>
                          )}
                          {dictEntry?.tags?.slice(0, 2).map((tag, i) => (
                            <span key={i} style={{
                              fontSize: 10,
                              color: 'rgba(26,26,26,0.6)',
                              backgroundColor: 'rgba(26,26,26,0.06)',
                              padding: '3px 8px',
                            }}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* 释义 - 更大字体 */}
                      <div style={{ marginBottom: 24 }}>
                        <div style={{
                          fontSize: 10,
                          color: 'rgba(26,26,26,0.5)',
                          letterSpacing: '2px',
                          textTransform: 'uppercase',
                          marginBottom: 12,
                          fontWeight: 600,
                        }}>
                          Definitions
                        </div>
                        {dictEntry?.definitions && dictEntry.definitions.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            {dictEntry.definitions.map((def, i) => (
                              <div key={i} style={{ display: 'flex', gap: 12 }}>
                                <span style={{
                                  fontSize: 16,
                                  fontWeight: 700,
                                  color: '#C41E3A',
                                  minWidth: 28,
                                }}>
                                  {def.num || i + 1}.
                                </span>
                                <div style={{ flex: 1 }}>
                                  {def.usage && (
                                    <span style={{
                                      fontSize: 10,
                                      backgroundColor: 'rgba(196,30,58,0.1)',
                                      padding: '2px 8px',
                                      marginRight: 8,
                                      textTransform: 'uppercase',
                                      letterSpacing: '1px',
                                    }}>
                                      {def.usage}
                                    </span>
                                  )}
                                  <span style={{ fontSize: 17, color: '#1a1a1a', lineHeight: 1.6 }}>
                                    {def.english}
                                  </span>
                                  {def.chinese && (
                                    <div style={{ fontSize: 15, color: 'rgba(26,26,26,0.7)', marginTop: 4, lineHeight: 1.5 }}>
                                      {toSimplifiedChinese(def.chinese)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ fontSize: 17, color: '#1a1a1a', lineHeight: 1.8 }}>
                            {toSimplifiedChinese(currentWord?.meaning || '')}
                          </div>
                        )}
                      </div>

                      {/* 例句 - 两列布局 */}
                      {(() => {
                        const examples = dictEntry?.examples && dictEntry.examples.length > 0
                          ? dictEntry.examples
                          : Array.isArray(currentWord?.examples) ? currentWord.examples : []
                        if (examples.length === 0) return null
                        return (
                          <div>
                            <div style={{
                              fontSize: 10,
                              color: 'rgba(26,26,26,0.5)',
                              letterSpacing: '2px',
                              textTransform: 'uppercase',
                              marginBottom: 12,
                              fontWeight: 600,
                            }}>
                              Examples
                            </div>
                            <div style={{ 
                              display: 'grid', 
                              gridTemplateColumns: examples.length > 1 ? '1fr 1fr' : '1fr',
                              gap: 16,
                            }}>
                              {examples.slice(0, 4).map((ex, i) => (
                                <div key={i} style={{
                                  padding: '14px 18px',
                                  backgroundColor: 'rgba(26,26,26,0.03)',
                                  borderLeft: '3px solid #C41E3A',
                                }}>
                                  <div style={{ fontSize: 14, color: '#1a1a1a', fontStyle: 'italic', lineHeight: 1.6, whiteSpace: 'pre-line' }}>"{toSimplifiedChinese(ex)}"</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })()}
                    </>
                  )}
                </div>

                {/* 评分按钮 */}
                {isFlipped ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                    {ratingConfig.map(r => (
                      <button
                        key={r.value}
                        onClick={() => handleRate(r.value)}
                        style={{
                          padding: '16px 12px',
                          border: `2px solid ${r.color}`,
                          backgroundColor: 'transparent',
                          color: r.color,
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.backgroundColor = r.color
                          e.currentTarget.style.color = '#fff'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.backgroundColor = 'transparent'
                          e.currentTarget.style.color = r.color
                        }}
                      >
                        <div style={{ fontSize: 15, marginBottom: 2 }}>{r.label}</div>
                        <div style={{ fontSize: 10, opacity: 0.7 }}>{r.days}</div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    onClick={() => setIsFlipped(true)}
                    style={{
                      padding: '14px 32px',
                      backgroundColor: '#1a1a1a',
                      color: '#F5F0E8',
                      border: 'none',
                      fontSize: 13,
                      fontWeight: 600,
                      letterSpacing: '2px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      textTransform: 'uppercase',
                    }}
                  >
                    <Eye size={16} />
                    显示答案
                  </button>
                )}
              </div>
            )}

            {mode === 'spelling' && currentWord && (
              <div style={{
                border: '3px solid #1a1a1a',
                backgroundColor: '#fff',
                padding: '40px',
                minHeight: 'calc(100vh - 280px)',
                display: 'flex',
                flexDirection: 'column',
              }}>
                <div style={{
                  fontSize: 10,
                  color: 'rgba(26,26,26,0.5)',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  marginBottom: 24,
                  fontWeight: 600,
                }}>
                  Spelling Practice
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
                  <div style={{
                    fontSize: 22,
                    color: '#1a1a1a',
                    lineHeight: 1.8,
                    textAlign: 'center',
                    maxWidth: 700,
                    padding: '24px 32px',
                    backgroundColor: 'rgba(26,26,26,0.03)',
                    border: '1px solid rgba(26,26,26,0.1)',
                  }}>
                    {currentWord.meaning}
                  </div>

                  <input
                    type="text"
                    value={spellingInput}
                    onChange={e => {
                      setSpellingInput(e.target.value)
                      if (spellingResult === 'wrong') setSpellingResult(null)
                    }}
                    onKeyDown={e => e.key === 'Enter' && handleSpellingSubmit()}
                    placeholder="输入英文单词..."
                    disabled={spellingResult === 'correct'}
                    style={{
                      width: '100%',
                      maxWidth: 420,
                      padding: '18px 28px',
                      fontSize: 28,
                      border: `2px solid ${spellingResult === 'correct' ? '#2D5016' : spellingResult === 'wrong' ? '#C41E3A' : '#1a1a1a'}`,
                      backgroundColor: spellingResult === 'correct' ? 'rgba(45,80,22,0.05)' : '#F5F0E8',
                      color: '#1a1a1a',
                      textAlign: 'center',
                      fontFamily: '"Playfair Display", serif',
                      outline: 'none',
                    }}
                    autoFocus
                  />

                  {spellingResult === 'wrong' && (
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 15, color: '#C41E3A', marginBottom: 8, fontWeight: 600 }}>
                        正确答案: <strong>{currentWord.word}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(26,26,26,0.5)' }}>
                        重新输入或点击跳过
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 14 }}>
                    <button
                      onClick={handleSpellingSubmit}
                      disabled={spellingResult === 'correct'}
                      style={{
                        padding: '14px 36px',
                        backgroundColor: spellingResult === 'correct' ? '#2D5016' : '#1a1a1a',
                        color: '#F5F0E8',
                        border: 'none',
                        fontSize: 13,
                        fontWeight: 600,
                        letterSpacing: '2px',
                        cursor: 'pointer',
                        textTransform: 'uppercase',
                      }}
                    >
                      {spellingResult === 'correct' ? '✓ 正确' : '提交'}
                    </button>
                    {spellingResult === 'wrong' && (
                      <button
                        onClick={handleSpellingShowAnswer}
                        style={{
                          padding: '14px 28px',
                          backgroundColor: 'transparent',
                          border: '2px solid rgba(26,26,26,0.3)',
                          color: '#1a1a1a',
                          fontSize: 13,
                          cursor: 'pointer',
                          letterSpacing: '1px',
                        }}
                      >
                        跳过
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {mode === 'sentence' && currentWord && !sentenceExample && (
              <div style={{
                border: '3px solid #1a1a1a',
                backgroundColor: '#fff',
                padding: '40px',
                minHeight: 'calc(100vh - 280px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <p style={{ fontSize: 16, color: 'rgba(26,26,26,0.5)', marginBottom: 24 }}>
                  当前单词没有可用的例句
                </p>
                <button
                  onClick={() => handleSkip()}
                  style={{
                    padding: '14px 36px',
                    backgroundColor: '#1a1a1a',
                    color: '#F5F0E8',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                  }}
                >
                  跳过
                </button>
              </div>
            )}

            {mode === 'sentence' && currentWord && sentenceExample && (
              <div style={{
                border: '3px solid #1a1a1a',
                backgroundColor: '#fff',
                padding: '32px',
                minHeight: 'calc(100vh - 280px)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'auto',
              }}>
                <div style={{
                  fontSize: 10,
                  color: 'rgba(26,26,26,0.5)',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  marginBottom: 24,
                  fontWeight: 600,
                }}>
                  Sentence Completion
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
                  <div style={{
                    fontSize: 22,
                    color: '#1a1a1a',
                    fontStyle: 'italic',
                    lineHeight: 1.8,
                    textAlign: 'center',
                    padding: '24px 32px',
                    backgroundColor: 'rgba(26,26,26,0.03)',
                    borderLeft: '4px solid #C41E3A',
                    width: '100%',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                  }}>
                    {sentenceExample.en}
                  </div>

                  <div style={{
                    fontSize: 15,
                    color: 'rgba(26,26,26,0.7)',
                    textAlign: 'center',
                    width: '100%',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    lineHeight: 1.6,
                  }}>
                    {toSimplifiedChinese(sentenceExample.cn)}
                  </div>

                  <input
                    type="text"
                    value={sentenceInput}
                    onChange={e => {
                      setSentenceInput(e.target.value)
                      if (sentenceResult === 'wrong') setSentenceResult(null)
                    }}
                    onKeyDown={e => e.key === 'Enter' && handleSentenceSubmit()}
                    placeholder="输入所缺单词..."
                    disabled={sentenceResult === 'correct'}
                    style={{
                      width: '100%',
                      maxWidth: 400,
                      padding: '16px 24px',
                      fontSize: 22,
                      border: `2px solid ${sentenceResult === 'correct' ? '#2D5016' : sentenceResult === 'wrong' ? '#C41E3A' : '#1a1a1a'}`,
                      backgroundColor: sentenceResult === 'correct' ? 'rgba(45,80,22,0.05)' : '#F5F0E8',
                      color: '#1a1a1a',
                      textAlign: 'center',
                      fontFamily: '"Playfair Display", serif',
                      outline: 'none',
                    }}
                    autoFocus
                  />

                  {sentenceResult === 'wrong' && (
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 15, color: '#C41E3A', marginBottom: 8, fontWeight: 600 }}>
                        正确答案: <strong>{sentenceExample.blank}</strong>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 14 }}>
                    <button
                      onClick={handleSentenceSubmit}
                      disabled={sentenceResult === 'correct'}
                      style={{
                        padding: '14px 36px',
                        backgroundColor: sentenceResult === 'correct' ? '#2D5016' : '#1a1a1a',
                        color: '#F5F0E8',
                        border: 'none',
                        fontSize: 13,
                        fontWeight: 600,
                        letterSpacing: '2px',
                        cursor: 'pointer',
                        textTransform: 'uppercase',
                      }}
                    >
                      {sentenceResult === 'correct' ? '✓ 正确' : '提交'}
                    </button>
                    {sentenceResult === 'wrong' && (
                      <button
                        onClick={handleSentenceShowAnswer}
                        style={{
                          padding: '14px 28px',
                          backgroundColor: 'transparent',
                          border: '2px solid rgba(26,26,26,0.3)',
                          color: '#1a1a1a',
                          fontSize: 13,
                          cursor: 'pointer',
                          letterSpacing: '1px',
                        }}
                      >
                        跳过
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 右侧：单词信息 - 更紧凑 */}
          <div style={{ width: 220, flexShrink: 0 }}>
            <div style={{
              border: '2px solid #1a1a1a',
              backgroundColor: '#fff',
              marginBottom: 16,
            }}>
              <div style={{
                padding: '12px',
                borderBottom: '2px solid #1a1a1a',
                backgroundColor: '#1a1a1a',
              }}>
                <div style={{
                  fontSize: 10,
                  color: '#F5F0E8',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  fontWeight: 600,
                }}>
                  当前单词
                </div>
              </div>
              <div style={{ padding: '20px' }}>
                <div style={{
                  fontFamily: '"Playfair Display", serif',
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#1a1a1a',
                  marginBottom: 6,
                  wordBreak: 'break-all',
                }}>
                  {currentWord?.word}
                </div>
                {currentWord?.wordbookName && (
                  <div style={{
                    fontSize: 10,
                    color: 'rgba(26,26,26,0.5)',
                    letterSpacing: '1px',
                  }}>
                    来自: {currentWord.wordbookName}
                  </div>
                )}
              </div>
            </div>

            {/* 记忆进度 */}
            <div style={{
              border: '2px solid #1a1a1a',
              backgroundColor: '#F5F0E8',
              padding: '20px',
            }}>
              <div style={{
                fontSize: 10,
                color: 'rgba(26,26,26,0.5)',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                marginBottom: 12,
                fontWeight: 600,
              }}>
                Progress
              </div>
              <div style={{
                height: 8,
                backgroundColor: 'rgba(26,26,26,0.1)',
                border: '1px solid rgba(26,26,26,0.15)',
                marginBottom: 10,
              }}>
                <div style={{
                  height: '100%',
                  width: `${progress}%`,
                  backgroundColor: '#C41E3A',
                }} />
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                color: 'rgba(26,26,26,0.6)',
                fontFamily: '"Playfair Display", serif',
              }}>
                <span>{currentIndex + 1} / {words.length}</span>
                <span>{Math.round(progress)}%</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
