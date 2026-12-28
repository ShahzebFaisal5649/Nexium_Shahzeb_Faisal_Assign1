import type { Quote } from './quotes'

/** Draws a quote as a 1080 x 1350 image and downloads it. */
export async function downloadCard(quote: Quote) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f7f4ee'
  c.fillRect(0, 0, 1080, 1350)
  c.fillStyle = '#9c2f1c'
  c.fillRect(96, 96, 120, 10)

  const lines = (size: number) => {
    c.font = `${size}px Newsreader, Georgia, serif`
    const out: string[] = []
    let line = ''
    for (const word of quote.text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (c.measureText(next).width > 888 && line) {
        out.push(line)
        line = word
      } else line = next
    }
    return [...out, line]
  }
  let size = 80
  let text = lines(size)
  while (text.length * size * 1.25 > 820 && size > 30) text = lines((size -= 4))

  c.fillStyle = '#1d1b18'
  text.forEach((line, i) => c.fillText(line, 96, 240 + size + i * size * 1.25))
  c.font = '600 38px "Public Sans", Arial, sans-serif'
  c.fillText(quote.author, 96, 1170, 888)
  c.fillStyle = '#5c574e'
  c.font = '30px "Public Sans", Arial, sans-serif'
  c.fillText(quote.source, 96, 1222, 888)

  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = `quote-${quote.author.toLowerCase().replace(/[^a-z]+/g, '-')}.png`
  link.click()
}
