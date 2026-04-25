import type { Word } from '../types'

interface MarqueeProps {
  words: Word[]
}

export default function Marquee({ words }: MarqueeProps) {
  const dueWords = words.filter(w => !w.nextReview || w.nextReview <= Date.now())
  if (dueWords.length === 0) return null

  return (
    <div
      style={{
        height: 40,
        backgroundColor: '#2D2926',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        color: 'rgba(250, 248, 245, 0.7)',
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        letterSpacing: '0.3px',
      }}
    >
      <span style={{ color: '#E85A4F', fontWeight: 600 }}>•</span>
      <span>
        今日待复习 <strong style={{ color: '#FAF8F5', fontWeight: 600 }}>{dueWords.length}</strong> 个单词
      </span>
    </div>
  )
}
