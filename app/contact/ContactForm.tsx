'use client'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { bySlug } from '../lib/quotes'

const ISSUES = 'https://github.com/ShahzebFaisal5649/Nexium_Shahzeb_Faisal_Assign1/issues/new'

export default function ContactForm() {
  const [kind, setKind] = useState('Wrong attribution')
  const asked = bySlug(useSearchParams().get('quote') ?? '')
  const [message, setMessage] = useState(asked ? `About this line: "${asked.text}" (${asked.author}, ${asked.source})\n\n` : '')
  const href = `${ISSUES}?${new URLSearchParams({ title: kind, body: message })}`

  return (
    <form
      className="stack own-form"
      onSubmit={(e) => {
        e.preventDefault()
        window.open(href, '_blank', 'noopener,noreferrer')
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
      <p className="note">GitHub issues are public and need a GitHub account. Do not include private details.</p>
      <button className="btn btn-solid">Open draft on GitHub</button>
    </form>
  )
}
