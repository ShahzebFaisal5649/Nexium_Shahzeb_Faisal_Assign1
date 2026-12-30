'use client'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { bySlug } from '../lib/quotes'

const ISSUES = 'https://github.com/ShahzebFaisal5649/Nexium_Shahzeb_Faisal_Assign1/issues/new'

export default function ContactForm() {
  const [kind, setKind] = useState('Wrong attribution')
  const asked = bySlug(useSearchParams().get('quote') ?? '')
  const [message, setMessage] = useState(asked ? `About this line: "${asked.text}" (${asked.author}, ${asked.source})\n\n` : '')
  const [agreed, setAgreed] = useState(false)
  // Anything sent goes to a public page, so contact details are stopped before they get there.
  const personal = /[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d(?:[\s().-]?\d){9,}/.test(message)
  const href = `${ISSUES}?${new URLSearchParams({ title: kind, body: message })}`

  return (
    <form
      className="stack own-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!personal && agreed) window.open(href, '_blank', 'noopener,noreferrer')
      }}
    >
      <label>About
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option>Wrong attribution</option>
          <option>Suggest a quote</option>
          <option>Something is broken</option>
        </select>
      </label>
      <label>Message
        <textarea required rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
      </label>
      {personal && <p className="form-error" role="alert">Your message looks like it has an email address or phone number. Remove it: everyone can read what you post.</p>}
      <label className="agree">
        <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>I understand this becomes a public GitHub issue that anyone can read. Posting it needs a GitHub account.</span>
      </label>
      <button className="btn btn-solid" disabled={personal}>Open draft on GitHub</button>
    </form>
  )
}
