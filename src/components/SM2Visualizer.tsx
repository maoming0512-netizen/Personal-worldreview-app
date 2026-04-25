import { useMemo } from 'react'
import { calculateSM2 } from '../utils/sm2'

interface SM2VisualizerProps {
  word?: {
    repetitions: number
    ef: number
    interval: number
  }
}

export default function SM2Visualizer({ word }: SM2VisualizerProps) {
  // Generate data for visualization
  const chartData = useMemo(() => {
    const base = word || { repetitions: 0, ef: 2.5, interval: 0 }
    const data: { label: string; interval: number; color: string }[] = []

    // Simulate next 6 reviews with different ratings
    let sim = { ...base }
    const ratings: ('again' | 'hard' | 'good' | 'easy')[] = ['again', 'hard', 'good', 'good', 'easy', 'easy']
    const ratingLabels = { again: '忘记', hard: '困难', good: '良好', easy: '简单' }
    const ratingColors = { again: '#F44336', hard: '#FF9800', good: '#4CAF50', easy: '#2196F3' }

    for (let i = 0; i < 6; i++) {
      const rating = ratings[i]
      const ratingNum = rating === 'again' ? 1 : rating === 'hard' ? 2 : rating === 'good' ? 3 : 4
      sim = calculateSM2(ratingNum as 1 | 2 | 3 | 4, sim)

      data.push({
        label: `${ratingLabels[rating]}`,
        interval: sim.interval,
        color: ratingColors[rating]
      })
    }

    return data
  }, [word])

  const maxInterval = Math.max(...chartData.map(d => d.interval), 1)

  return (
    <div style={{
      backgroundColor: '#FAF8F5',
      borderRadius: 12,
      padding: '20px',
      border: '1px solid rgba(45,41,38,0.08)',
    }}>
      <h3 style={{
        fontSize: 14,
        fontWeight: 600,
        color: '#2D2926',
        margin: '0 0 16px 0',
        fontFamily: 'Inter, sans-serif',
      }}>
        SM-2 记忆曲线
      </h3>

      {/* Bar Chart */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
        {chartData.map((item, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontSize: 11,
              color: 'rgba(45,41,38,0.6)',
              width: 40,
              textAlign: 'right',
              fontFamily: 'Inter, sans-serif',
            }}>
              {item.label}
            </span>
            <div style={{
              flex: 1,
              height: 20,
              backgroundColor: 'rgba(45,41,38,0.05)',
              borderRadius: 4,
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${(item.interval / maxInterval) * 100}%`,
                height: '100%',
                backgroundColor: item.color,
                borderRadius: 4,
                transition: 'width 0.3s ease',
              }} />
            </div>
            <span style={{
              fontSize: 11,
              color: '#2D2926',
              fontWeight: 500,
              width: 50,
              fontFamily: 'Inter, sans-serif',
            }}>
              {item.interval}天
            </span>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div style={{
        display: 'flex',
        gap: 16,
        paddingTop: 12,
        borderTop: '1px solid rgba(45,41,38,0.08)',
        flexWrap: 'wrap',
      }}>
        {[
          { color: '#F44336', label: '忘记 (1天)' },
          { color: '#FF9800', label: '困难 (3天)' },
          { color: '#4CAF50', label: '良好 (SM-2)' },
          { color: '#2196F3', label: '简单 (延长)' },
        ].map((item, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              backgroundColor: item.color,
            }} />
            <span style={{
              fontSize: 10,
              color: 'rgba(45,41,38,0.5)',
              fontFamily: 'Inter, sans-serif',
            }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
