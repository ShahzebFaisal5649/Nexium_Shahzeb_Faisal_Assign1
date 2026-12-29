import type { Quote } from './quotes'

export const FORMATS = {
  portrait: { label: 'Portrait 4:5', w: 1080, h: 1350 },
  square: { label: 'Square 1:1', w: 1080, h: 1080 },
  story: { label: 'Story 9:16', w: 1080, h: 1920 },
  wide: { label: 'Wide 16:9', w: 1600, h: 900 },
}
export const PAPERS = {
  chalk: { label: 'Chalk', bg: '#f6f1ea', ink: '#2e1b16', soft: '#6d564d', mark: '#0f6e8c' },
  clay: { label: 'Terracotta', bg: '#a8503a', ink: '#fdf8f1', soft: '#fbe6da', mark: '#fdf8f1' },
  peacock: { label: 'Peacock', bg: '#0c5a73', ink: '#f6f1ea', soft: '#c4dbe2', mark: '#f0b49c' },
  umber: { label: 'Umber', bg: '#2e1b16', ink: '#f6f1ea', soft: '#c6b1a6', mark: '#e08a70' },
  sand: { label: 'Sand', bg: '#e6d8c3', ink: '#2e1b16', soft: '#5f483d', mark: '#8e3f2c' },
}
export const FONTS = {
  serif: { label: 'Caslon', body: '"Libre Caslon Text", Georgia, serif', style: '' },
  italic: { label: 'Italic', body: '"Libre Caslon Text", Georgia, serif', style: 'italic ' },
  sans: { label: 'Franklin', body: '"Libre Franklin", Arial, sans-serif', style: '' },
}
export const CARD_FONTS = ['40px "Libre Caslon Text"', 'italic 40px "Libre Caslon Text"', '40px "Libre Franklin"', '600 40px "Libre Franklin"']
export interface CardOptions {
  format: keyof typeof FORMATS
  paper: keyof typeof PAPERS
  font: keyof typeof FONTS
  align: 'left' | 'center'
  source: boolean
  border: boolean
}
export const DEFAULT_CARD: CardOptions = { format: 'portrait', paper: 'chalk', font: 'serif', align: 'left', source: true, border: false }

export function wrapText(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (let word of text.split(/\s+/)) {
    // A single word wider than the card is broken, so typed text can never run off the edge.
    while (c.measureText(word).width > width && word.length > 1) {
      let cut = word.length - 1
      while (cut > 1 && c.measureText(word.slice(0, cut)).width > width) cut -= 1
      if (line) lines.push(line)
      lines.push(word.slice(0, cut))
      line = ''
      word = word.slice(cut)
    }
    const next = line ? `${line} ${word}` : word
    if (c.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

export function drawCard(canvas: HTMLCanvasElement, quote: Quote, o: CardOptions) {
  const { w, h } = FORMATS[o.format]
  const paper = PAPERS[o.paper]
  const font = FONTS[o.font]
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  c.fillStyle = paper.bg
  c.fillRect(0, 0, w, h)
  const pad = Math.round(Math.min(w, h) * 0.095)
  if (o.border) {
    c.strokeStyle = paper.mark
    c.lineWidth = 3
    c.strokeRect(pad / 2.4, pad / 2.4, w - pad / 1.2, h - pad / 1.2)
  }
  const x = o.align === 'center' ? w / 2 : pad
  const width = w - pad * 2
  c.textAlign = o.align
  c.fillStyle = paper.mark
  c.fillRect(o.align === 'center' ? w / 2 - 60 : pad, pad, 120, 10)

  const top = pad + 70
  const bottom = h - pad - (o.source ? 130 : 70)
  let size = o.format === 'wide' ? 78 : 84
  let lines: string[]
  for (;;) {
    c.font = `${font.style}${size}px ${font.body}`
    lines = wrapText(c, quote.text, width)
    if (lines.length * size * 1.25 <= bottom - top || size <= 24) break
    size -= 3
  }
  // Narrow the measure while the line count holds, so the last line is not a lone word.
  let measure = width
  while (measure > width * 0.6 && wrapText(c, quote.text, measure - 20).length === lines.length) measure -= 20
  lines = wrapText(c, quote.text, measure)
  const offset = top + Math.max(0, (bottom - top - lines.length * size * 1.25) / 2)
  c.fillStyle = paper.ink
  lines.forEach((line, i) => c.fillText(line, x, offset + size + i * size * 1.25))

  const fit = (text: string) => {
    let t = text
    while (c.measureText(t).width > width && t.length > 4) t = `${t.slice(0, -2).trimEnd()}…`.replace('……', '…')
    return t
  }
  c.font = '600 40px "Libre Franklin", Arial, sans-serif'
  c.fillText(fit(quote.author), x, h - pad - (o.source ? 52 : 0))
  if (o.source) {
    c.fillStyle = paper.soft
    c.font = '30px "Libre Franklin", Arial, sans-serif'
    c.fillText(fit(quote.source), x, h - pad)
  }
}

export const cardName = (quote: Quote) => `quote-${quote.author.toLowerCase().replace(/[^a-z]+/g, '-')}.png`
