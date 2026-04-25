import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Award, TrendingUp, CheckCircle, XCircle, AlertCircle, Star, ArrowLeft, Eye, EyeOff } from 'lucide-react'
import type { Rating, Word } from '../types'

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
  warning: '#B8860B',
}

export default function ReviewResultPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { results = [], total = 0, drill, wordbookId } = (location.state || {}) as { results: Array<{ word: Word; rating: Rating }>; total: number; drill?: boolean; wordbookId?: number }
  const [showReview, setShowReview] = useState(false)

  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 }
  results.forEach(r => { counts[r.rating] = (counts[r.rating] || 0) + 1 })
  const mastered = counts[3] + counts[4]
  const accuracy = results.length > 0 ? Math.round((mastered / results.length) * 100) : 0

  const ratingLabels = [
    { key: 1 as Rating, label: '不会', count: counts[1], color: '#8B4513', icon: XCircle },
    { key: 2 as Rating, label: '模糊', count: counts[2], color: '#B8860B', icon: AlertCircle },
    { key: 3 as Rating, label: '掌握', count: counts[3], color: '#2D5016', icon: CheckCircle },
    { key: 4 as Rating, label: '很熟', count: counts[4], color: '#1a1a1a', icon: Star },
  ]

  return (
    <div style={{ height: '100%', overflow: 'auto', backgroundColor: VINTAGE.bg }}>
      <div style={{ maxWidth: 700, margin: '0 auto', padding: '24px 20px' }}>
        {/* 报纸头 */}
        <div style={{ textAlign: 'center', marginBottom: 28, padding: '20px 0', borderBottom: '3px double ' + VINTAGE.border }}>
          <div style={{ fontSize: 10, color: VINTAGE.textMuted, letterSpacing: '4px', textTransform: 'uppercase', marginBottom: 8 }}>The Daily Review</div>
          <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 32, fontWeight: 700, color: VINTAGE.text, letterSpacing: '2px' }}>
            今日复习完成
          </h1>
          <div style={{ fontSize: 12, color: VINTAGE.accent, marginTop: 8, fontStyle: 'italic' }}>
            Great Job! Keep Learning
          </div>
        </div>

        {/* 统计卡片 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
          {[
            { icon: TrendingUp, label: '复习词数', value: results.length },
            { icon: Award, label: '新掌握', value: mastered },
            { icon: CheckCircle, label: '正确率', value: accuracy + '%' },
          ].map((item, i) => {
            const Icon = item.icon
            return (
              <div key={i} style={{ border: '2px solid ' + VINTAGE.border, padding: '20px', textAlign: 'center', backgroundColor: VINTAGE.paper }}>
                <Icon size={20} color={VINTAGE.accent} style={{ margin: '0 auto 10px' }} />
                <div style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 700, color: VINTAGE.text }}>{item.value}</div>
                <div style={{ fontSize: 11, color: VINTAGE.textMuted, marginTop: 4, letterSpacing: '1px', textTransform: 'uppercase' }}>{item.label}</div>
              </div>
            )
          })}
        </div>

        {/* 评级分布 */}
        <div style={{ border: '2px solid ' + VINTAGE.border, padding: '20px 24px', backgroundColor: VINTAGE.paper, marginBottom: 24 }}>
          <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 16, fontWeight: 600 }}>评级分布 · Rating Distribution</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ratingLabels.map(r => {
              const pct = results.length > 0 ? (r.count / results.length) * 100 : 0
              const Icon = r.icon
              return (
                <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Icon size={16} color={r.color} />
                  <span style={{ fontSize: 12, color: VINTAGE.text, width: 40, fontWeight: 500 }}>{r.label}</span>
                  <div style={{ flex: 1, height: 10, backgroundColor: 'rgba(26,26,26,0.06)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, backgroundColor: r.color, transition: 'width 0.5s ease' }} />
                  </div>
                  <span style={{ fontSize: 13, color: VINTAGE.text, width: 30, textAlign: 'right', fontWeight: 600, fontFamily: '"Playfair Display", serif' }}>{r.count}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* 操作按钮 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
          <button
            onClick={() => setShowReview(!showReview)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '12px 24px',
              backgroundColor: VINTAGE.accent,
              color: '#fff',
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '1px',
            }}
          >
            {showReview ? <EyeOff size={16} /> : <Eye size={16} />}
            {showReview ? '收起回顾' : '回顾今日'}
          </button>

          <button
            onClick={() => navigate('/study-stats')}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '12px 24px',
              backgroundColor: VINTAGE.text,
              color: VINTAGE.bg,
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '1px',
            }}
          >
            <TrendingUp size={16} />
            薄弱分析
          </button>

          {drill && (
            <button
              onClick={() => navigate('/review', { state: { drill: true, wordbookId } })}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '12px 24px',
                backgroundColor: VINTAGE.success,
                color: '#fff',
                border: 'none',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                letterSpacing: '1px',
              }}
            >
              🔄 再刷一次
            </button>
          )}

          <button
            onClick={() => navigate('/')}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '12px 24px',
              backgroundColor: 'transparent',
              color: VINTAGE.text,
              border: '2px solid ' + VINTAGE.border,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '1px',
            }}
          >
            <ArrowLeft size={16} />
            返回首页
          </button>
        </div>

        {/* 今日回顾列表 */}
        {showReview && (
          <div style={{ border: '2px solid ' + VINTAGE.border, padding: '20px 24px', backgroundColor: VINTAGE.paper }}>
            <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 16, fontWeight: 600 }}>今日回顾 · Today's Review</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {results.map((r, i) => {
                const ratingColor = r.rating >= 3 ? VINTAGE.success : r.rating === 2 ? VINTAGE.warning : VINTAGE.accent
                const ratingLabel = r.rating === 4 ? '很熟' : r.rating === 3 ? '掌握' : r.rating === 2 ? '模糊' : '不会'
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 16px', backgroundColor: 'rgba(26,26,26,0.03)', borderLeft: '3px solid ' + ratingColor }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 15, fontWeight: 600, color: VINTAGE.text, fontFamily: '"Playfair Display", serif' }}>{r.word.word}</span>
                      <span style={{ fontSize: 10, padding: '3px 10px', backgroundColor: ratingColor + '15', color: ratingColor, fontWeight: 600, letterSpacing: '1px' }}>{ratingLabel}</span>
                    </div>
                    <div style={{ fontSize: 13, color: 'rgba(26,26,26,0.65)', lineHeight: 1.5 }}>{r.word.meaning}</div>
                    {r.word.example && (
                      <span style={{ fontSize: 12, color: VINTAGE.textMuted, fontStyle: 'italic' }}>"{r.word.example}"</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
