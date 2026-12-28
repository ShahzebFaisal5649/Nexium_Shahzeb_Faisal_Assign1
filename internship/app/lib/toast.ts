'use client'
type Listener = (message: string) => void
const listeners = new Set<Listener>()
export const toast = (message: string) => listeners.forEach((l) => l(message))
export const onToast = (l: Listener) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

export async function copyText(text: string, done = 'Copied') {
  try {
    await navigator.clipboard.writeText(text)
    toast(done)
  } catch {
    toast('Copying is blocked in this browser.')
  }
}

export function download(name: string, content: string, type = 'text/plain;charset=utf-8') {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
