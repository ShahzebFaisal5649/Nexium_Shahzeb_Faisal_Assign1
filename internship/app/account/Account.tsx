'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { accountRemoved, api, renameUser, signIn, signOut, useStore, type User } from '../lib/store'
import { setTheme } from '../lib/theme'
import { toast } from '../lib/toast'

/** Runs a form action, showing its error next to the form. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = (action: (form: HTMLFormElement, fields: Record<string, string>) => Promise<unknown>) => async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setError('')
    try {
      await action(form, Object.fromEntries(new FormData(form)) as Record<string, string>)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }
  return { busy, run, error: error && <p className="form-error" role="alert">{error}</p> }
}

export default function Account() {
  const { ready, user, accounts, library } = useStore()
  if (!ready) return <section className="wrap page"><h1>Account</h1><div className="skeleton" /></section>
  return (
    <section className="wrap page">
      {user ? <Settings user={user} /> : accounts === 'unavailable' ? (
        <>
          <h1>Account</h1>
          <p className="notice">Accounts are unavailable right now. Everything else still works, and what you save is kept on this device.</p>
        </>
      ) : <SignIn count={library.saved.length + library.collections.length + Object.keys(library.learning).length} />}
      <div className="settings"><Appearance /></div>
    </section>
  )
}

function SignIn({ count }: { count: number }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const { busy, run, error } = useAction()
  return (
    <div className="split split-even">
      <div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Make it yours'}</h1>
        <p className="lede">An account keeps your saved quotes, notes, collections and own lines with you on any device.</p>
        {count > 0 && <p className="notice">What you have saved on this device will move into your account when you sign in.</p>}
      </div>
      <div className="card">
        <div className="tabs tabs-row" role="tablist">
          <button role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')}>Sign in</button>
          <button role="tab" aria-selected={mode === 'register'} onClick={() => setMode('register')}>Create account</button>
        </div>
        <form key={mode} className="stack" onSubmit={run(async (_, fields) => { await signIn(mode, fields); toast('Signed in') })}>
          {mode === 'register' && <label>Name<input name="name" required maxLength={60} autoComplete="name" /></label>}
          <label>Email<input name="email" type="email" required maxLength={160} autoComplete="email" /></label>
          <label>Password<input name="password" type="password" required minLength={8} maxLength={200} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
          {error}
          <button className="btn btn-solid" disabled={busy}>{busy ? 'One moment' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          <p className="muted small">{mode === 'register' ? 'At least 8 characters. Password reset by email is not available yet, so keep it somewhere safe.' : 'Forgotten passwords cannot be reset by email yet.'}</p>
        </form>
      </div>
    </div>
  )
}

function Settings({ user }: { user: User }) {
  const profile = useAction()
  const password = useAction()
  const remove = useAction()
  return (
    <>
      <h1>Account</h1>
      <p className="lede">Signed in as {user.email}. Member since {new Date(user.since).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.</p>
      <div className="row">
        <Link className="btn btn-solid" href="/saved">Open my library</Link>
        <button className="btn" onClick={() => signOut().then(() => toast('Signed out')).catch((e) => toast(e.message))}>Sign out</button>
      </div>
      <div className="settings">
        <form className="stack" onSubmit={profile.run(async (_, f) => { const r = await api<{ user: User }>('account/profile', f); renameUser(r.user); toast('Name updated') })}>
          <h2>Profile</h2>
          <label>Name shown on shared collections<input name="name" required maxLength={60} defaultValue={user.name} /></label>
          {profile.error}
          <button className="btn" disabled={profile.busy}>Save name</button>
        </form>
        <form className="stack" onSubmit={password.run(async (form, f) => { await api('account/password', f); form.reset(); toast('Password changed. Other devices are signed out.') })}>
          <h2>Password</h2>
          <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
          <label>New password<input name="next" type="password" required minLength={8} maxLength={200} autoComplete="new-password" /></label>
          {password.error}
          <button className="btn" disabled={password.busy}>Change password</button>
        </form>
        <form className="stack" onSubmit={remove.run(async (_, f) => {
          if (!confirm('Delete your account and everything saved in it? This cannot be undone.')) return
          await api('account/delete', f)
          accountRemoved()
          toast('Account deleted')
        })}>
          <h2>Delete account</h2>
          <p className="muted small">Removes your saved quotes, notes, collections, shared links, postcards, learning progress and own quotes. Download a backup from My library first if you want one.</p>
          <label>Your password<input name="password" type="password" required autoComplete="current-password" /></label>
          {remove.error}
          <button className="btn danger" disabled={remove.busy}>Delete account</button>
        </form>
      </div>
    </>
  )
}

function Appearance() {
  const [theme, setChoice] = useState('system')
  const [rate, setRate] = useState('1')
  useEffect(() => {
    const read = () => {
      try {
        setChoice(localStorage.getItem('quotegen:theme') ?? 'system')
        setRate(localStorage.getItem('quotegen:rate') ?? '1')
      } catch {}
    }
    read()
    window.addEventListener('quotegen:theme', read)
    return () => window.removeEventListener('quotegen:theme', read)
  }, [])
  return (
    <div className="stack">
      <h2>On this device</h2>
      <label>Theme
        <select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}>
          <option value="system">Match my device</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label>Read aloud speed
        <select value={rate} onChange={(e) => { setRate(e.target.value); try { localStorage.setItem('quotegen:rate', e.target.value) } catch {} }}>
          <option value="0.8">Slow</option>
          <option value="1">Normal</option>
          <option value="1.2">Fast</option>
        </select>
      </label>
    </div>
  )
}
