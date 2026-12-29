'use client'
import { useEffect, useRef, useState } from 'react'

/** Fades a block up when it first scrolls into view. Content is visible without JavaScript. */
export default function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'waiting' | 'in'>('idle')

  useEffect(() => {
    const el = ref.current!
    if (el.getBoundingClientRect().top < window.innerHeight) return
    setState('waiting')
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setState('in')
        seen.disconnect()
      }
    }, { rootMargin: '0px 0px -8% 0px' })
    seen.observe(el)
    return () => seen.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal reveal-${state} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}
