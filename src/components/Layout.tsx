import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  Home, BookOpen, Brain, PlusCircle, BarChart3, Settings, Library
} from 'lucide-react'
import Marquee from './Marquee'

const navItems = [
  { to: '/', icon: Home, label: '首页' },
  { to: '/review', icon: Brain, label: '复习' },
  { to: '/wordbooks', icon: Library, label: '词书' },
  { to: '/add', icon: PlusCircle, label: '添加' },
  { to: '/stats', icon: BarChart3, label: '统计' },
  { to: '/settings', icon: Settings, label: '设置' },
]

export default function Layout() {
  const [dueWords, setDueWords] = useState<any[]>([])
  const location = useLocation()

  useEffect(() => {
    const fetchDue = async () => {
      try {
        const words = await window.reviewAPI.getDue({ limit: 30 })
        setDueWords(words || [])
      } catch { setDueWords([]) }
    }
    fetchDue()
    const interval = setInterval(fetchDue, 60000)
    return () => clearInterval(interval)
  }, [location.pathname])

  return (
    <div style={{ display: 'flex', width: '100%', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 210,
          minWidth: 210,
          backgroundColor: '#2D2926',
          display: 'flex',
          flexDirection: 'column',
          padding: '32px 0',
          position: 'relative',
          zIndex: 100,
        }}
      >
        {/* Logo */}
        <div style={{ padding: '0 28px', marginBottom: 40 }}>
          <h1
            style={{
              fontFamily: '"Playfair Display", serif',
              fontSize: 22,
              fontWeight: 600,
              color: '#FAF8F5',
              letterSpacing: '-0.5px',
              lineHeight: 1.2,
            }}
          >
            WordReview
          </h1>
          <p
            style={{
              fontSize: 10,
              color: 'rgba(250, 248, 245, 0.4)',
              marginTop: 4,
              letterSpacing: '1px',
              textTransform: 'uppercase',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            私人复习引擎
          </p>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, padding: '0 16px' }}>
          {navItems.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '11px 14px',
                  borderRadius: 8,
                  color: isActive ? '#FAF8F5' : 'rgba(250, 248, 245, 0.5)',
                  backgroundColor: isActive ? '#E85A4F' : 'transparent',
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  transition: 'all 0.2s ease',
                  letterSpacing: '0.3px',
                })}
              >
                <Icon size={17} strokeWidth={2} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Footer */}
        <div style={{ padding: '0 28px', marginTop: 'auto' }}>
          <p style={{ fontSize: 10, color: 'rgba(250, 248, 245, 0.25)' }}>
            v1.0.0
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <main
          style={{
            flex: 1,
            overflow: 'auto',
            backgroundColor: '#FAF8F5',
            padding: '36px 40px',
          }}
        >
          <Outlet />
        </main>
        <Marquee words={dueWords} />
      </div>
    </div>
  )
}
