'use client'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import SendPostcard from '../components/SendPostcard'
import { DEFAULT_CARD, FONTS, FORMATS, PAPERS, cardName, drawCard, type CardOptions } from '../lib/card'
import { QUOTES, cap, type Quote } from '../lib/quotes'
import { quoteOfTheDay } from '../lib/search.mjs'
import { useStore } from '../lib/store'
import { toast } from '../lib/toast'

const CardStage = dynamic(() => import('../components/CardStage'), { ssr: false, loading: () => <div className="card-stage" aria-hidden /> })

export default function Studio() {
  const asked = useSearchParams().get('quote')
  const { library } = useStore()
  const [choice, setChoice] = useState('')
  const [options, setOptions] = useState<CardOptions>(DEFAULT_CARD)
  const pool = useMemo<Quote[]>(() => [...library.own, ...QUOTES], [library.own])
  const key = (q: Quote) => q.slug ?? q.id

  useEffect(() => {
    try { setOptions({ ...DEFAULT_CARD, ...JSON.parse(localStorage.getItem('quotegen:card') ?? '{}') }) } catch {}
  }, [])
  const quote = pool.find((q) => key(q) === (choice || asked)) ?? quoteOfTheDay(QUOTES)
  const safe: CardOptions = FORMATS[options.format] && PAPERS[options.paper] && FONTS[options.font] ? options : DEFAULT_CARD

  function change(patch: Partial<CardOptions>) {
    const next = { ...safe, ...patch }
    setOptions(next)
    try { localStorage.setItem('quotegen:card', JSON.stringify(next)) } catch {}
  }

  const render = async () => {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    drawCard(canvas, quote, safe)
    return canvas
  }
  async function save() {
    const link = document.createElement('a')
    link.href = (await render()).toDataURL('image/png')
    link.download = cardName(quote)
    link.click()
    toast('Card downloaded')
  }
  async function copy() {
    try {
      const blob = render().then((c) => new Promise<Blob>((done, fail) => c.toBlob((b) => (b ? done(b) : fail()), 'image/png')))
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast('Image copied')
    } catch {
      toast('This browser cannot copy images. Download it instead.')
    }
  }

  const choices = <K extends string>(legend: string, value: K, list: Record<K, { label: string; bg?: string }>, set: (k: K) => void) => (
    <fieldset>
      <legend>{legend}</legend>
      <div className="choices">
        {(Object.keys(list) as K[]).map((k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => set(k)}>
            {list[k].bg && <i style={{ background: list[k].bg }} />}{list[k].label}
          </button>
        ))}
      </div>
    </fieldset>
  )

  return (
    <section className="wrap page">
      <h1>Card studio</h1>
      <p className="lede">Choose a line, set it, and take it with you. Drag the card to turn it over.</p>
      <div className="studio">
        <div className="studio-controls">
          <label>Quote
            <select value={key(quote)} onChange={(e) => setChoice(e.target.value)}>
              {library.own.length > 0 && <optgroup label="Your quotes">{library.own.map((q) => <option key={q.id} value={q.id}>{q.text.slice(0, 60)}</option>)}</optgroup>}
              {[...new Set(QUOTES.map((q) => q.topic))].map((t) => (
                <optgroup key={t} label={cap(t)}>
                  {QUOTES.filter((q) => q.topic === t).map((q) => <option key={q.id} value={q.slug}>{q.author}: {q.text.slice(0, 48)}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {choices('Shape', safe.format, FORMATS, (format) => change({ format }))}
          {choices('Paper', safe.paper, PAPERS, (paper) => change({ paper }))}
          {choices('Type', safe.font, FONTS, (font) => change({ font }))}
          {choices('Alignment', safe.align, { left: { label: 'Left' }, center: { label: 'Centred' } }, (align) => change({ align }))}
          <label className="check"><input type="checkbox" checked={safe.source} onChange={(e) => change({ source: e.target.checked })} />Print the source</label>
          <label className="check"><input type="checkbox" checked={safe.border} onChange={(e) => change({ border: e.target.checked })} />Thin frame</label>
          <div className="row">
            <button type="button" className="btn btn-solid" onClick={save}>Download PNG</button>
            <button type="button" className="btn" onClick={copy}>Copy image</button>
            <SendPostcard quote={quote} paper={safe.paper} />
          </div>
          <p className="muted small">{FORMATS[safe.format].w} by {FORMATS[safe.format].h} pixels</p>
        </div>
        <CardStage quote={quote} options={safe} />
      </div>
    </section>
  )
}
