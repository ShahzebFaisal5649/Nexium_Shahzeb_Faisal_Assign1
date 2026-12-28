'use client'
import { useEffect, useRef } from 'react'
import { drawCard, type CardOptions } from '../lib/card'
import type { Quote } from '../lib/quotes'

export default function CardPreview({ quote, options }: { quote: Quote; options: CardOptions }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let gone = false
    Promise.all(['40px Newsreader', 'italic 40px Newsreader', '600 40px "Public Sans"'].map((f) => document.fonts.load(f))).finally(() => {
      if (!gone && ref.current) drawCard(ref.current, quote, options)
    })
    return () => { gone = true }
  }, [quote, options])
  return <canvas ref={ref} role="img" aria-label={`Card: ${quote.text} ${quote.author}`} />
}
