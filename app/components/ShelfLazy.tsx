'use client'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'

const Shelf = dynamic(() => import('./Shelf'), { ssr: false, loading: () => <div className="shelf-stage" aria-hidden /> })

/** three.js is fetched only when the shelf is about to scroll into view. */
export default function ShelfLazy() {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true)
        seen.disconnect()
      }
    }, { rootMargin: '300px' })
    seen.observe(ref.current!)
    return () => seen.disconnect()
  }, [])
  return <div ref={ref} className="shelf-slot">{near && <Shelf />}</div>
}
