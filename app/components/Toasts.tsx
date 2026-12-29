'use client'
import { useEffect, useState } from 'react'
import { onToast } from '../lib/toast'

export default function Toasts() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([])
  useEffect(() => {
    let n = 0
    return onToast((text) => {
      const id = ++n
      setItems((list) => [...list.slice(-2), { id, text }])
      setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 3800)
    })
  }, [])
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((i) => <p key={i.id}>{i.text}</p>)}
    </div>
  )
}
