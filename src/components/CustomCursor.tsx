import { useEffect, useRef } from 'react'

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const posRef = useRef({ x: -100, y: -100 })
  const ringPosRef = useRef({ x: -100, y: -100 })
  const isHoveringRef = useRef(false)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    document.body.style.cursor = 'none'

    const onMouseMove = (e: MouseEvent) => {
      posRef.current = { x: e.clientX, y: e.clientY }
    }

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const isInteractive = target.closest('button, a, [role="button"], input, textarea, select, [data-hover]')
      isHoveringRef.current = !!isInteractive
    }

    const animate = () => {
      const dot = dotRef.current
      const ring = ringRef.current
      if (!dot || !ring) { rafRef.current = requestAnimationFrame(animate); return }

      const { x, y } = posRef.current
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${isHoveringRef.current ? 1.5 : 1})`

      ringPosRef.current.x += (x - ringPosRef.current.x) * 0.12
      ringPosRef.current.y += (y - ringPosRef.current.y) * 0.12
      const rx = ringPosRef.current.x
      const ry = ringPosRef.current.y
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%) scale(${isHoveringRef.current ? 1.5 : 1})`

      rafRef.current = requestAnimationFrame(animate)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseover', onMouseOver)
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      document.body.style.cursor = ''
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseover', onMouseOver)
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, pointerEvents: 'none', zIndex: 99999 }}>
      <div
        ref={dotRef}
        style={{
          position: 'absolute', width: 10, height: 10,
          borderRadius: '50%', backgroundColor: '#E85A4F',
          transition: 'transform 0.15s ease',
          willChange: 'transform',
        }}
      />
      <div
        ref={ringRef}
        style={{
          position: 'absolute', width: 44, height: 44,
          borderRadius: '50%', border: '1.5px solid #E85A4F',
          opacity: 0.5, transition: 'transform 0.25s ease, opacity 0.25s ease',
          willChange: 'transform',
        }}
      />
    </div>
  )
}
