import { useState, useEffect, useMemo } from 'react'
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, PointElement, LineElement, Title, Filler
} from 'chart.js'
import { Doughnut, Line } from 'react-chartjs-2'
import { BookOpen, TrendingUp, Clock, AlertTriangle, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { ReviewStats, HeatmapData, Word } from '../types'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, Filler)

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

export default function StatsPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<ReviewStats | null>(null)
  const [heatmap, setHeatmap] = useState<HeatmapData[]>([])
  const [weakWords, setWeakWords] = useState<Word[]>([])
  const [expandedId, setExpandedId] = useState<number | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, h] = await Promise.all([
          window.reviewAPI.getStats(),
          window.reviewAPI.heatmap(),
        ])
        setStats(s)
        setHeatmap(h || [])
        const words = await window.wordAPI.list({ status: 'learning', sort: 'mistake_count', limit: 10 })
        setWeakWords(words.filter(w => w.mistakeCount > 0))
      } catch (e) { console.error(e) }
    }
    load()
  }, [])

  const doughnutData = {
    labels: ['学习中', '已掌握'],
    datasets: [{
      data: [stats?.learning || 0, stats?.mastered || 0],
      backgroundColor: [VINTAGE.warning, VINTAGE.success],
      borderWidth: 0,
      hoverOffset: 4,
    }],
  }

  const lineData = {
    labels: stats?.weeklyTrend?.map(d => d.date.slice(5)) || [],
    datasets: [{
      label: '复习量',
      data: stats?.weeklyTrend?.map(d => d.count) || [],
      borderColor: VINTAGE.accent,
      backgroundColor: 'rgba(196, 30, 58, 0.08)',
      fill: true,
      tension: 0.4,
      pointRadius: 3,
      pointBackgroundColor: VINTAGE.accent,
      pointBorderColor: VINTAGE.paper,
      pointBorderWidth: 2,
    }],
  }

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false, color: VINTAGE.borderLight }, ticks: { font: { size: 10 }, color: VINTAGE.textMuted } },
      y: { grid: { color: VINTAGE.borderLight }, ticks: { font: { size: 10 }, color: VINTAGE.textMuted, stepSize: 1 } },
    },
  }

  const days = useMemo(() => {
    const year = new Date().getFullYear()
    const startDate = new Date(year, 0, 1)
    const daysArr: { date: string; count: number }[] = []
    const heatmapMap = new Map(heatmap.map(h => [h.date, h.count]))
    for (let i = 0; i < 365; i++) {
      const d = new Date(startDate)
      d.setDate(d.getDate() + i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      daysArr.push({ date: key, count: heatmapMap.get(key) || 0 })
    }
    return daysArr
  }, [heatmap])

  const getHeatColor = (count: number): string => {
    if (count === 0) return 'rgba(26,26,26,0.04)'
    if (count < 5) return 'rgba(196,30,58,0.2)'
    if (count < 15) return 'rgba(196,30,58,0.4)'
    if (count < 30) return 'rgba(196,30,58,0.65)'
    return 'rgba(196,30,58,0.95)'
  }

  return (
    <div style={{ height: '100%', overflow: 'auto', backgroundColor: VINTAGE.bg, padding: '24px 32px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {/* 顶部导航 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28, paddingBottom: 16, borderBottom: '2px solid ' + VINTAGE.border }}>
          <button onClick={() => navigate('/')} style={{ background: 'transparent', border: 'none', color: VINTAGE.text, padding: 8, cursor: 'pointer' }}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <div style={{ fontSize: 9, color: VINTAGE.textMuted, letterSpacing: '3px', textTransform: 'uppercase' }}>The Daily Review</div>
            <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: 26, fontWeight: 700, color: VINTAGE.text, letterSpacing: '1px' }}>学习统计</h1>
          </div>
        </div>

        {/* 统计卡片 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { icon: BookOpen, label: '总单词', value: stats?.totalWords || 0 },
            { icon: TrendingUp, label: '已掌握', value: stats?.mastered || 0 },
            { icon: Clock, label: '学习中', value: stats?.learning || 0 },
            { icon: BookOpen, label: '今日复习', value: stats?.todayReviewed || 0 },
          ].map((item, i) => {
            const Icon = item.icon
            return (
              <div key={i} style={{ border: '2px solid ' + VINTAGE.border, padding: '20px 22px', backgroundColor: VINTAGE.paper }}>
                <Icon size={18} color={VINTAGE.accent} style={{ marginBottom: 10 }} />
                <div style={{ fontFamily: '"Playfair Display", serif', fontSize: 28, fontWeight: 700, color: VINTAGE.text }}>{item.value}</div>
                <div style={{ fontSize: 11, color: VINTAGE.textMuted, marginTop: 4, letterSpacing: '1px', textTransform: 'uppercase' }}>{item.label}</div>
              </div>
            )
          })}
        </div>

        {/* 图表区 */}
        <div style={{ border: '2px solid ' + VINTAGE.border, padding: '24px 28px', backgroundColor: VINTAGE.paper, marginBottom: 24 }}>
          <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 16, fontWeight: 600 }}>Weekly Trend · 学习趋势</div>
          <div style={{ height: 240 }}>
            <Line data={lineData} options={lineOptions} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          {/* 热力图 */}
          <div style={{ border: '2px solid ' + VINTAGE.border, padding: '24px 28px', backgroundColor: VINTAGE.paper }}>
            <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 16, fontWeight: 600 }}>Heatmap · 打卡热力图</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              {days.map((d, i) => (
                <div key={i} title={`${d.date}: ${d.count} 次复习`}
                  style={{ width: 10, height: 10, backgroundColor: getHeatColor(d.count) }} />
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
              <span style={{ fontSize: 10, color: VINTAGE.textMuted }}>少</span>
              {[0, 1, 5, 15, 30].map((n, i) => <div key={i} style={{ width: 10, height: 10, backgroundColor: getHeatColor(n) }} />)}
              <span style={{ fontSize: 10, color: VINTAGE.textMuted }}>多</span>
            </div>
          </div>

          {/* 掌握分布 */}
          <div style={{ border: '2px solid ' + VINTAGE.border, padding: '24px 28px', backgroundColor: VINTAGE.paper }}>
            <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 16, fontWeight: 600 }}>Distribution · 掌握分布</div>
            <div style={{ height: 180 }}>
              <Doughnut data={doughnutData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { padding: 16, font: { size: 12 }, color: VINTAGE.text } } }, cutout: '65%' }} />
            </div>
          </div>
        </div>

        {/* 薄弱词汇 */}
        <div style={{ border: '2px solid ' + VINTAGE.border, padding: '24px 28px', backgroundColor: VINTAGE.paper }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <AlertTriangle size={18} color={VINTAGE.accent} />
            <div style={{ fontSize: 11, color: VINTAGE.textMuted, letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 600 }}>Weak Words · 薄弱词汇</div>
          </div>
          {weakWords.length === 0 ? (
            <p style={{ fontSize: 13, color: VINTAGE.textMuted, textAlign: 'center', padding: 24 }}>没有薄弱词汇，继续保持！</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {weakWords.map((w, idx) => {
                const isExpanded = expandedId === w.id
                return (
                  <div key={w.id} onClick={() => setExpandedId(isExpanded ? null : w.id)}
                    style={{ padding: '14px 18px', border: '1px solid ' + VINTAGE.borderLight, cursor: 'pointer', backgroundColor: isExpanded ? VINTAGE.bg : 'transparent' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isExpanded ? 8 : 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: VINTAGE.textMuted, width: 20 }}>{idx + 1}</span>
                        <span style={{ fontSize: 15, fontWeight: 700, color: VINTAGE.text, fontFamily: '"Playfair Display", serif' }}>{w.word}</span>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 600, color: VINTAGE.accent, backgroundColor: VINTAGE.accentLight, padding: '3px 10px' }}>
                        错误 {w.mistakeCount} 次
                      </span>
                    </div>
                    <div style={{ paddingLeft: 30, fontSize: 13, color: VINTAGE.textMuted, lineHeight: 1.6, overflow: 'hidden', textOverflow: isExpanded ? 'clip' : 'ellipsis', whiteSpace: isExpanded ? 'normal' : 'nowrap' }}>
                      {w.meaning}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
