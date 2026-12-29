'use client'
import { useEffect, useRef } from 'react'
import { CARD_FONTS, drawCard, type CardOptions } from '../lib/card'
import type { Quote } from '../lib/quotes'

export default function CardPreview({ quote, options }: { quote: Quote; options: CardOptions }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let gone = false
    Promise.all(CARD_FONTS.map((f) => document.fonts.load(f))).finally(() => {
      if (!gone && ref.current) drawCard(ref.current, quote, options)
    })
    return () => { gone = true }
  }, [quote, options])
  return <canvas ref={ref} role="img" aria-label={`Card: ${quote.text} ${quote.author}`} />
}
