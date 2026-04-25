import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, RefreshCw, Eye, EyeOff } from 'lucide-react'
import type { Word } from '../types'

// 复古报刊配色
const VINTAGE = {
  bg: '#F5F0E8',
  paper: '#FFFCF8',
  text: '#1a1a1a',
  textMuted: 'rgba(26,26,26,0.5)',
  accent: '#C41E3A',
  accentLight: 'rgba(196,30,58,0.15)',
  border: '#1a1a1a',
  borderLight: 'rgba(26,26,26,0.15)',
  success: '#2D5016',
  warning: '#B8860B',
  brown: '#8B4513',
  brownLight: 'rgba(139,69,19,0.15)',
}

// 繁体字到简体字的映射（常用字）
const traditionalToSimplified: Record<string, string> = {
  '書': '书', '評': '评', '論': '论', '語': '语', '學': '学',
  '體': '体', '統': '统', '計': '计', '劃': '划', '劇': '剧',
  '場': '场', '電': '电', '視': '视', '聽': '听', '讀': '读',
  '寫': '写', '說': '说', '話': '话', '記': '记', '者': '者',
  '報': '报', '紙': '纸', '雑': '杂', '誌': '志', '網': '网',
  '絡': '络', '時': '时', '間': '间', '現': '现', '實': '实',
  '際': '际', '對': '对', '應': '应', '該': '该', '當': '当',
  '過': '过', '進': '进', '來': '来', '開': '开', '關': '关',
  '係': '系', '總': '总', '結': '结', '構': '构',
}

// 过滤繁体字并优化释义格式
function processMeaning(meaning: string): string {
  if (!meaning) return ''
  
  // 1. 转换繁体字到简体字
  let simplified = meaning
  for (const [trad, simp] of Object.entries(traditionalToSimplified)) {
    simplified = simplified.replace(new RegExp(trad, 'g'), simp)
  }
  
  // 2. 清理多余空格和换行
  simplified = simplified.replace(/\s+/g, ' ').trim()
  
  // 3. 如果释义太长，截取前200字符并添加省略号
  if (simplified.length > 200) {
    simplified = simplified.slice(0, 200) + '...'
  }
  
  return simplified
}

// 格式化释义，按编号分段
function formatMeaning(meaning: string): string[] {
  const processed = processMeaning(meaning)
  if (!processed) return []
  
  // 尝试按数字编号分段 (1. 2. 3. 或 1) 2) 3))
  const segments = processed.split(/(?=\d+[\.\)])/g).filter(s => s.trim())
  
  if (segments.length > 1) {
    return segments.map(s => s.trim()).filter(s => s)
  }
  
  // 如果没有编号，按分号或句号分段
  return processed.split(/[;；。]/g).map(s => s.trim()).filter(s => s)
}

// 浮动单词组件
interface FloatingWordProps {
  word: Word
  x: number
  y: number
  isHovered: boolean
  onHover: () => void
  onLeave: () => void
  onClick: () => void
}

function FloatingWord({ word, x, y, isHovered, onHover, onLeave, onClick }: FloatingWordProps) {
  const [offsetY, setOffsetY] = useState(0)
  
  // 浮动动画
  useEffect(() => {
    let startTime = Date.now()
    const duration = 3000 + Math.random() * 2000
    const amplitude = 8 + Math.random() * 6
    
    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = (elapsed % duration) / duration
      const yOffset = Math.sin(progress * Math.PI * 2) * amplitude
      setOffsetY(yOffset)
      requestAnimationFrame(animate)
    }
    
    const id = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onClick={onClick}
      style={{
        position: 'absolute',
        left: x,
        top: y + offsetY,
        cursor: 'pointer',
        zIndex: isHovered ? 10 : 1,
        transition: 'transform 0.3s ease',
        transform: isHovered ? 'scale(1.1)' : 'scale(1)',
      }}
    >
      {/* 单词卡片 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 16px',
        backgroundColor: VINTAGE.paper,
        border: `2px solid ${VINTAGE.brown}`,
        boxShadow: isHovered 
          ? '0 8px 24px rgba(139,69,19,0.25)'
          : '0 4px 12px rgba(139,69,19,0.1)',
      }}>
        <span style={{
          fontSize: 16,
          fontWeight: 700,
          color: VINTAGE.brown,
          fontFamily: '"Playfair Display", serif',
          letterSpacing: '0.5px',
        }}>
          {word.word}
        </span>
        
        {/* 错误次数标记 */}
        <span style={{
          fontSize: 11,
          fontWeight: 700,
          color: VINTAGE.accent,
          backgroundColor: VINTAGE.accentLight,
          padding: '2px 8px',
          minWidth: 22,
          textAlign: 'center',
        }}>
          {word.mistakeCount}
        </span>
      </div>
    </div>
  )
}

// 生成不重叠的位置
function generateWordPositions(words: Word[], width: number, height: number) {
  const positions: { x: number; y: number }[] = []
  const wordWidth = 140
  const wordHeight = 50
  const padding = 40
  
  words.forEach(() => {
    let x: number, y: number
    let attempts = 0
    
    do {
      x = padding + Math.random() * (width - wordWidth - 2 * padding)
      y = padding + Math.random() * (height - wordHeight - 2 * padding)
      attempts++
    } while (
      attempts < 100 &&
      positions.some(p => {
        const dx = p.x - x
        const dy = p.y - y
        return Math.abs(dx) < wordWidth + 20 && Math.abs(dy) < wordHeight + 20
      })
    )
    
    positions.push({ x, y })
  })
  
  return positions
}

export default function StudyStatsPage() {
  const navigate = useNavigate()
  const [weakWords, setWeakWords] = useState<Word[]>([])
  const [loading, setLoading] = useState(true)
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [selectedWord, setSelectedWord] = useState<Word | null>(null)
  const [showMeaning, setShowMeaning] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const load = async () => {
      try {
        const words = await window.wordAPI.list({ status: 'learning', sort: 'mistake_count', limit: 30 })
        const weak = words.filter(w => w.mistakeCount > 0)
        setWeakWords(weak)
      } catch (e) { console.error(e) }
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        })
      }
    }
    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [])

  const wordPositions = useMemo(() => {
    const width = dimensions.width || 800
    const height = dimensions.height || 600
    return generateWordPositions(weakWords, width, height)
  }, [weakWords, dimensions])

  const maxMistakes = useMemo(() => 
    Math.max(...weakWords.map(w => w.mistakeCount), 1)
  , [weakWords])

  const totalMistakes = useMemo(() => 
    weakWords.reduce((sum, w) => sum + w.mistakeCount, 0)
  , [weakWords])

  if (loading) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: VINTAGE.bg }}>
        <div style={{ color: VINTAGE.textMuted, fontFamily: '"Playfair Display", serif' }}>Loading...</div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: VINTAGE.bg }}>
      {/* 顶部导航 */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        padding: '16px 24px',
        borderBottom: '2px solid ' + VINTAGE.border,
        backgroundColor: VINTAGE.paper,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button 
            onClick={() => navigate(-1)}
            style={{ background: 'transparent', border: 'none', color: VINTAGE.text, cursor: 'pointer', padding: 8 }}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div style={{ fontSize: 9, color: VINTAGE.textMuted, letterSpacing: '3px', textTransform: 'uppercase' }}>
              The Daily Review
            </div>
            <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 22, fontWeight: 700, color: VINTAGE.text, letterSpacing: '1px' }}>
              薄弱词汇分析
            </h1>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '1px', textTransform: 'uppercase' }}>薄弱词汇</div>
            <div style={{ fontFamily: '"Playfair Display", serif', fontSize: 24, fontWeight: 700, color: VINTAGE.accent }}>
              {weakWords.length}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '1px', textTransform: 'uppercase' }}>总错误</div>
            <div style={{ fontFamily: '"Playfair Display", serif', fontSize: 24, fontWeight: 700, color: VINTAGE.text }}>
              {totalMistakes}
            </div>
          </div>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* 左侧：浮动单词可视化 */}
        <div 
          ref={containerRef}
          style={{ 
            flex: 1, 
            position: 'relative',
            background: `radial-gradient(ellipse at center, ${VINTAGE.paper} 0%, ${VINTAGE.bg} 100%)`,
            overflow: 'hidden',
          }}
        >
          {/* 背景装饰网格 */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `
              linear-gradient(${VINTAGE.borderLight} 1px, transparent 1px),
              linear-gradient(90deg, ${VINTAGE.borderLight} 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
            opacity: 0.3,
          }} />

          {weakWords.length === 0 ? (
            <div style={{ 
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
            }}>
              <div style={{ 
                width: 120, 
                height: 120, 
                borderRadius: '50%',
                background: `radial-gradient(circle at 30% 30%, ${VINTAGE.success}, ${VINTAGE.success}88)`,
                margin: '0 auto 20px',
                boxShadow: `0 20px 60px ${VINTAGE.success}44`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <span style={{ fontSize: 48 }}>✓</span>
              </div>
              <div style={{ fontFamily: '"Playfair Display", serif', fontSize: 24, color: VINTAGE.text, marginBottom: 8 }}>
                没有薄弱词汇
              </div>
              <div style={{ fontSize: 14, color: VINTAGE.textMuted }}>继续保持，你做得很好！</div>
            </div>
          ) : (
            <>
              {/* 渲染所有浮动单词 */}
              {weakWords.map((word, index) => {
                const pos = wordPositions[index]
                if (!pos) return null
                
                return (
                  <FloatingWord
                    key={word.id}
                    word={word}
                    x={pos.x}
                    y={pos.y}
                    isHovered={hoveredId === word.id}
                    onHover={() => setHoveredId(word.id)}
                    onLeave={() => setHoveredId(null)}
                    onClick={() => { setSelectedWord(word); setShowMeaning(false) }}
                  />
                )
              })}

              {/* 图例 */}
              <div style={{
                position: 'absolute',
                bottom: 20,
                left: 20,
                padding: '16px 20px',
                backgroundColor: VINTAGE.paper,
                border: '2px solid ' + VINTAGE.border,
              }}>
                <div style={{ fontSize: 11, color: VINTAGE.textMuted, marginBottom: 12, letterSpacing: '1px', textTransform: 'uppercase' }}>
                  错误次数图例
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {[1, Math.ceil(maxMistakes / 2), maxMistakes].map((count, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        backgroundColor: VINTAGE.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        fontWeight: 700,
                        color: '#fff',
                      }}>
                        {count}
                      </div>
                      <span style={{ fontSize: 12, color: VINTAGE.text }}>{count}次</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* 右侧：选中单词详情 */}
        <div style={{ 
          width: 320, 
          borderLeft: '2px solid ' + VINTAGE.border,
          backgroundColor: VINTAGE.paper,
          padding: 24,
          overflow: 'auto',
        }}>
          {selectedWord ? (
            <div>
              {/* 单词标题 */}
              <div style={{ 
                padding: '20px',
                border: '3px solid ' + VINTAGE.brown,
                marginBottom: 20,
                textAlign: 'center',
              }}>
                <div style={{ 
                  fontFamily: '"Playfair Display", serif', 
                  fontSize: 32, 
                  fontWeight: 700, 
                  color: VINTAGE.brown,
                  marginBottom: 8,
                }}>
                  {selectedWord.word}
                </div>
                <div style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  backgroundColor: VINTAGE.accent,
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 600,
                }}>
                  错误 {selectedWord.mistakeCount} 次
                </div>
              </div>

              {/* 释义显示区 */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}>
                  <span style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase' }}>
                    Meaning
                  </span>
                  <button
                    onClick={() => setShowMeaning(!showMeaning)}
                    style={{
                      background: 'transparent',
                      border: '1px solid ' + VINTAGE.border,
                      padding: '6px 12px',
                      fontSize: 11,
                      color: VINTAGE.text,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {showMeaning ? <EyeOff size={12} /> : <Eye size={12} />}
                    {showMeaning ? '隐藏' : '显示'}
                  </button>
                </div>
                
                <div style={{
                  padding: '16px',
                  backgroundColor: VINTAGE.bg,
                  border: '2px solid ' + VINTAGE.borderLight,
                  minHeight: 80,
                  filter: showMeaning ? 'none' : 'blur(4px)',
                  userSelect: showMeaning ? 'auto' : 'none',
                }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {formatMeaning(selectedWord.meaning).map((segment, idx) => (
                      <div key={idx} style={{ 
                        fontSize: 14, 
                        color: VINTAGE.text, 
                        lineHeight: 1.7,
                        paddingBottom: idx < formatMeaning(selectedWord.meaning).length - 1 ? 10 : 0,
                        borderBottom: idx < formatMeaning(selectedWord.meaning).length - 1 ? '1px solid ' + VINTAGE.borderLight : 'none',
                      }}>
                        {segment}
                      </div>
                    ))}
                  </div>
                </div>
                {!showMeaning && (
                  <div style={{ fontSize: 11, color: VINTAGE.textMuted, marginTop: 8, textAlign: 'center' }}>
                    点击显示按钮查看释义
                  </div>
                )}
              </div>

              {/* 例句 */}
              {selectedWord.example && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11, color: VINTAGE.textMuted, marginBottom: 12, letterSpacing: '2px', textTransform: 'uppercase' }}>
                    Example
                  </div>
                  <div style={{
                    padding: '14px 16px',
                    backgroundColor: 'rgba(26,26,26,0.03)',
                    borderLeft: '3px solid ' + VINTAGE.brown,
                    fontSize: 13,
                    color: VINTAGE.text,
                    fontStyle: 'italic',
                    lineHeight: 1.6,
                  }}>
                    "{selectedWord.example}"
                  </div>
                </div>
              )}

              {/* 操作按钮 */}
              <button
                onClick={() => navigate('/review')}
                style={{
                  width: '100%',
                  padding: '14px',
                  backgroundColor: VINTAGE.brown,
                  color: '#fff',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <RefreshCw size={14} />
                去复习
              </button>
            </div>
          ) : (
            <div style={{ 
              height: '100%', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: VINTAGE.textMuted,
            }}>
              <div style={{ 
                width: 80, 
                height: 80, 
                borderRadius: '50%',
                border: '2px dashed ' + VINTAGE.borderLight,
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <span style={{ fontSize: 24 }}>👆</span>
              </div>
              <div style={{ fontSize: 14 }}>点击左侧单词</div>
              <div style={{ fontSize: 12, marginTop: 4, opacity: 0.7 }}>查看单词详情</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
