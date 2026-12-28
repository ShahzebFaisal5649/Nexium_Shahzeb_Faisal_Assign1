'use client'
import { useEffect, useState } from 'react'
import type { Quote } from '../lib/quotes'
import { useLibrary } from '../lib/store'
import { downloadCard } from '../lib/card'

export default function QuoteActions({ quote }: { quote: Quote }) {
  const { library, toggle } = useLibrary()
  const [status, setStatus] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [canSpeak, setCanSpeak] = useState(false)
  const saved = library.saved.includes(quote.id)
  const line = `"${quote.text}" (${quote.author})`

  useEffect(() => setCanSpeak('speechSynthesis' in window), [])
  useEffect(() => {
    setStatus('')
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
      setSpeaking(false)
    }
  }, [quote.id])

  async function copy() {
    try {
      await navigator.clipboard.writeText(line)
      setStatus('Copied')
    } catch {
      setStatus('Copy is blocked in this browser')
    }
  }

  async function share() {
    if (!navigator.share) return copy()
    // Closing the share sheet rejects the promise, which is not an error.
    await navigator.share({ text: line }).catch(() => {})
  }

  function listen() {
    const synth = window.speechSynthesis
    synth.cancel()
    if (speaking) return setSpeaking(false)
    const utterance = new SpeechSynthesisUtterance(`${quote.text} ${quote.author}.`)
    utterance.onend = utterance.onerror = () => setSpeaking(false)
    synth.speak(utterance)
    setSpeaking(true)
  }

  return (
    <div className="actions">
      <button className="btn" aria-pressed={saved} onClick={() => toggle(quote.id)}>{saved ? 'Saved' : 'Save'}</button>
      <button className="btn" onClick={copy}>Copy</button>
      <button className="btn" onClick={share}>Share</button>
      <button className="btn" onClick={() => downloadCard(quote)}>Image</button>
      {canSpeak && <button className="btn" aria-pressed={speaking} onClick={listen}>{speaking ? 'Stop' : 'Listen'}</button>}
      <span role="status" className="status">{status}</span>
    </div>
  )
}
