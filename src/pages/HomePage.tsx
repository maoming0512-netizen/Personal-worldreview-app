import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Flame, BookOpen, ArrowRight, TrendingUp, Clock, Plus, Upload } from 'lucide-react'
import type { Word, Wordbook, ReviewStats } from '../types'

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

export default function HomePage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<ReviewStats | null>(null)
  const [wordbooks, setWordbooks] = useState<Wordbook[]>([])
  const [recentWords, setRecentWords] = useState<Word[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, wbs, rw] = await Promise.all([
          window.reviewAPI.getStats(),
          window.wordbookAPI.list(),
          window.wordAPI.list({ limit: 8, sort: 'created_at' }),
        ])
        setStats(s)
        setWordbooks(wbs)
        setRecentWords(rw)
      } catch (e) { console.error(e) }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', backgroundColor: VINTAGE.bg }}>
        <div style={{ color: VINTAGE.textMuted, fontFamily: '"Playfair Display", serif', fontSize: 16 }}>Loading...</div>
      </div>
    )
  }

  const hasDue = (stats?.dueToday || 0) > 0

  return (
    <div style={{ height: '100%', backgroundColor: VINTAGE.bg, display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '12px 24px', boxSizing: 'border-box', width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 报纸头 - 更紧凑 */}
        <div style={{ textAlign: 'center', marginBottom: 12, padding: '8px 0', borderBottom: '3px double ' + VINTAGE.border, flexShrink: 0 }}>
          <div style={{ fontSize: 9, color: VINTAGE.textMuted, letterSpacing: '3px', textTransform: 'uppercase', marginBottom: 4 }}>The Daily Review</div>
          <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 700, color: VINTAGE.text, letterSpacing: '2px', marginBottom: 4 }}>
            WordReview
          </h1>
          <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '1px' }}>
            {new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {/* 今日任务卡片 */}
        <div style={{ border: '2px solid ' + VINTAGE.border, backgroundColor: VINTAGE.paper, padding: '14px 20px', marginBottom: 10, position: 'relative', flexShrink: 0 }}>
          <div style={{ position: 'absolute', top: 10, right: 12, fontSize: 9, color: VINTAGE.textMuted, letterSpacing: '1px', textTransform: 'uppercase' }}>Today's Task</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 10, color: VINTAGE.textMuted, marginBottom: 6, letterSpacing: '1px', textTransform: 'uppercase' }}>今日待复习</p>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: '"Playfair Display", serif', fontSize: 36, fontWeight: 700, color: VINTAGE.accent, lineHeight: 1 }}>{stats?.dueToday || 0}</span>
                <span style={{ fontSize: 12, color: VINTAGE.textMuted }}>词</span>
              </div>
              {stats && stats.todayReviewed > 0 && (
                <p style={{ fontSize: 11, color: VINTAGE.textMuted, marginTop: 4 }}>今日已复习 {stats.todayReviewed} 词</p>
              )}
            </div>
            <button onClick={() => navigate('/review')} disabled={!hasDue}
              style={{ backgroundColor: hasDue ? VINTAGE.accent : 'transparent', color: hasDue ? '#fff' : VINTAGE.textMuted, border: '2px solid ' + (hasDue ? VINTAGE.accent : VINTAGE.borderLight), padding: '10px 20px', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', letterSpacing: '1px', textTransform: 'uppercase' }}>
              {hasDue ? '开始复习' : '暂无任务'} <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* 统计行 - 3列 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 12, flexShrink: 0 }}>
          {[
            { icon: Flame, label: '连续打卡', value: stats?.streakDays || 0, unit: '天' },
            { icon: BookOpen, label: '总单词', value: stats?.totalWords || 0, unit: '' },
            { icon: TrendingUp, label: '已掌握', value: stats?.mastered || 0, unit: '' },
          ].map((item, i) => {
            const Icon = item.icon
            return (
              <div key={i} style={{ border: '2px solid ' + VINTAGE.border, padding: '18px 20px', backgroundColor: VINTAGE.paper }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <Icon size={18} color={VINTAGE.accent} />
                  <span style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '1px', textTransform: 'uppercase' }}>{item.label}</span>
                </div>
                <span style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 700, color: VINTAGE.text }}>{item.value}</span>
                <span style={{ fontSize: 13, color: VINTAGE.textMuted, marginLeft: 4 }}>{item.unit}</span>
              </div>
            )
          })}
        </div>

        {/* 两列布局 - 与上面3列对齐：词书占1列，最近添加占2列 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10, height: 320 }}>
          {/* 词书进度 - 与连续打卡对齐(1/3) */}
          <div style={{ border: '2px solid ' + VINTAGE.border, padding: '16px', backgroundColor: VINTAGE.paper, display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexShrink: 0 }}>
              <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: 14, fontWeight: 600, color: VINTAGE.text, letterSpacing: '1px' }}>词书进度</h2>
              <button onClick={() => navigate('/add')} style={{ background: 'transparent', border: '1px solid ' + VINTAGE.border, padding: '5px 10px', fontSize: 11, color: VINTAGE.text, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Plus size={12} /> 添加
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'auto', flex: 1 }}>
              {wordbooks.slice(0, 4).map(wb => {
                const pct = wb.wordCount > 0 ? Math.round(((stats?.mastered || 0) / (stats?.totalWords || 1)) * 100) : 0
                return (
                  <div key={wb.id} onClick={() => navigate(`/wordbooks/${wb.id}`)}
                    style={{ padding: '12px', border: '1px solid ' + VINTAGE.borderLight, cursor: 'pointer', backgroundColor: 'transparent', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: VINTAGE.text }}>{wb.name}</span>
                      <span style={{ fontSize: 11, color: VINTAGE.textMuted }}>{wb.wordCount} 词</span>
                    </div>
                    <div style={{ height: 5, backgroundColor: 'rgba(26,26,26,0.08)' }}>
                      <div style={{ height: '100%', width: `${pct}%`, backgroundColor: VINTAGE.accent, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                )
              })}
              {wordbooks.length === 0 && (
                <p style={{ fontSize: 12, color: VINTAGE.textMuted, textAlign: 'center', padding: 16 }}>还没有词书，去添加一些单词吧</p>
              )}
            </div>
          </div>

          {/* 最近添加 - 与总单词+已掌握对齐(2/3)，内部滚动 */}
          <div style={{ border: '2px solid ' + VINTAGE.border, padding: '16px', backgroundColor: VINTAGE.paper, display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexShrink: 0 }}>
              <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: 14, fontWeight: 600, color: VINTAGE.text, letterSpacing: '1px' }}>最近添加</h2>
              <span style={{ fontSize: 10, color: VINTAGE.textMuted }}>最近5词</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'auto', flex: 1 }}>
              {recentWords.slice(0, 5).map(w => {
                const shortMeaning = w.meaning.length > 60 ? w.meaning.slice(0, 60) + '...' : w.meaning
                return (
                  <div key={w.id} onClick={() => navigate(`/words/${w.id}`)}
                    style={{ padding: '10px 12px', border: '1px solid ' + VINTAGE.borderLight, cursor: 'pointer', flexShrink: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3, color: VINTAGE.text, fontFamily: '"Playfair Display", serif' }}>{w.word}</div>
                    <div style={{ fontSize: 11, color: VINTAGE.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shortMeaning}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
