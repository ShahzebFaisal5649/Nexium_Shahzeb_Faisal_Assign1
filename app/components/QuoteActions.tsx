'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { Quote } from '../lib/quotes'
import { dayNumber } from '../lib/search.mjs'
import { dispatch, useStore } from '../lib/store'
import { copyText, toast } from '../lib/toast'
import CollectButton from './CollectButton'

export default function QuoteActions({ quote }: { quote: Quote }) {
  const { library } = useStore()
  const [speaking, setSpeaking] = useState(false)
  const [canSpeak, setCanSpeak] = useState(false)
  const saved = library.saved.includes(quote.id)
  const learning = Boolean(library.learning[quote.id])
  const line = `"${quote.text}" (${quote.author}, ${quote.source})`

  useEffect(() => setCanSpeak('speechSynthesis' in window), [])
  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [quote.id])

  async function share() {
    if (!navigator.share) return copyText(line)
    const url = quote.slug ? `${location.origin}/quotes/${quote.slug}` : undefined
    // Closing the share sheet rejects the promise, which is not an error.
    await navigator.share({ text: line, url }).catch(() => {})
  }

  function listen() {
    const synth = window.speechSynthesis
    synth.cancel()
    if (speaking) return setSpeaking(false)
    const utterance = new SpeechSynthesisUtterance(`${quote.text} ${quote.author}.`)
    try { utterance.rate = Number(localStorage.getItem('quotegen:rate')) || 1 } catch {}
    utterance.onend = utterance.onerror = () => setSpeaking(false)
    synth.speak(utterance)
    setSpeaking(true)
  }

  return (
    <div className="actions">
      <button className="btn" aria-pressed={saved} onClick={() => dispatch({ type: saved ? 'unsave' : 'save', quoteId: quote.id })}>{saved ? 'Saved' : 'Save'}</button>
      <CollectButton quoteId={quote.id} />
      <button className="btn" aria-pressed={learning} title="Practise this line until you know it" onClick={() => {
        dispatch(learning ? { type: 'learn.drop', quoteId: quote.id } : { type: 'learn.set', quoteId: quote.id, box: 0, due: dayNumber(new Date()) })
        toast(learning ? 'Taken out of practice' : 'Added to Learn by heart')
      }}>{learning ? 'Learning' : 'Learn'}</button>
      <button className="btn" onClick={() => copyText(line)}>Copy</button>
      <button className="btn" onClick={share}>Share</button>
      <Link className="btn" href={`/studio?quote=${encodeURIComponent(quote.slug ?? quote.id)}`}>Make card</Link>
      {canSpeak && <button className="btn" aria-pressed={speaking} onClick={listen}>{speaking ? 'Stop' : 'Listen'}</button>}
    </div>
  )
}
