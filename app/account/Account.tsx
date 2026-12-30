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
  // Shown once, after sign-up or a reset, before anything else.
  const [code, setCode] = useState('')
  if (!ready) return <section className="wrap page"><h1>Account</h1><div className="skeleton" /></section>
  return (
    <section className="wrap page">
      {code ? <Code code={code} onDone={() => setCode('')} /> : user ? <Settings user={user} /> : accounts === 'unavailable' ? (
        <>
          <h1>Account</h1>
          <p className="notice">Accounts are unavailable right now. Everything else still works, and what you save is kept on this device.</p>
        </>
      ) : <SignIn count={library.saved.length + library.collections.length + Object.keys(library.learning).length} onCode={setCode} />}
      <div className="settings"><Appearance /></div>
    </section>
  )
}

function Code({ code, onDone }: { code: string; onDone: () => void }) {
  return (
    <div className="stack own-form">
      <h1>Save your recovery code</h1>
      <p className="lede">No email is sent. If you forget your password, this code is the only way back in. It is shown only once.</p>
      <p className="notice"><strong data-testid="recovery-code">{code}</strong></p>
      <div className="row">
        <button className="btn" onClick={() => navigator.clipboard.writeText(code).then(() => toast('Code copied'), () => toast('Copy it by hand'))}>Copy the code</button>
        <button className="btn btn-solid" onClick={onDone}>I have saved it</button>
      </div>
    </div>
  )
}

function SignIn({ count, onCode }: { count: number; onCode: (code: string) => void }) {
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login')
  const { busy, run, error } = useAction()
  return (
    <div className="split split-even">
      <div>
        <h1>{mode === 'login' ? 'Welcome back' : mode === 'recover' ? 'Reset your password' : 'Make it yours'}</h1>
        <p className="lede">An account keeps your saved quotes, notes, collections and own lines with you on any device.</p>
        {count > 0 && <p className="notice">What you have saved on this device will move into your account when you sign in.</p>}
      </div>
      <div className="card">
        <div className="tabs tabs-row" role="tablist">
          <button role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')}>Sign in</button>
          <button role="tab" aria-selected={mode === 'register'} onClick={() => setMode('register')}>Create account</button>
        </div>
        <form key={mode} className="stack" onSubmit={run(async (_, fields) => { const code = await signIn(mode, fields); if (code) onCode(code); toast('Signed in') })}>
          {mode === 'register' && <label>Name<input name="name" required maxLength={60} autoComplete="name" /></label>}
          <label>Email<input name="email" type="email" required maxLength={160} autoComplete="email" /></label>
          {mode === 'recover' && <label>Recovery code<input name="code" required maxLength={40} autoComplete="off" /></label>}
          <label>{mode === 'recover' ? 'New password' : 'Password'}<input name="password" type="password" required minLength={8} maxLength={200} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
          {error}
          <button className="btn btn-solid" disabled={busy}>{busy ? 'One moment' : mode === 'login' ? 'Sign in' : mode === 'recover' ? 'Set new password' : 'Create account'}</button>
          <p className="muted small">{mode === 'register' ? 'At least 8 characters. You will get a recovery code for a forgotten password.' : mode === 'recover' ? 'Use the code shown when you signed up, or the latest one made on this page. No email is sent.' : 'Forgotten your password? Use your recovery code.'}</p>
          {mode !== 'register' && <button type="button" className="btn" onClick={() => setMode(mode === 'login' ? 'recover' : 'login')}>{mode === 'login' ? 'Forgot password' : 'Back to sign in'}</button>}
        </form>
      </div>
    </div>
  )
}

function Settings({ user }: { user: User }) {
  const profile = useAction()
  const password = useAction()
  const remove = useAction()
  const recovery = useAction()
  const [code, setCode] = useState('')
  return (
    <>
      <h1>Account</h1>
      <p className="lede">Signed in as {user.email}. Member since {new Date(user.since).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.</p>
      {!user.hasRecoveryCode && <p className="notice">You have no recovery code, so a forgotten password could not be reset. Create one below.</p>}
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
        <form className="stack" onSubmit={recovery.run(async (form, f) => {
          const r = await api<{ recoveryCode: string }>('account/recovery-code', f)
          form.reset()
          setCode(r.recoveryCode)
          renameUser({ ...user, hasRecoveryCode: true })
        })}>
          <h2>Recovery code</h2>
          <p className="muted small">No email is sent, so this code is how you reset a forgotten password. It works once. {user.hasRecoveryCode ? 'You have one; making a new one replaces it.' : 'You have none yet.'}</p>
          {code && <p className="notice"><strong>{code}</strong><br />Write it down now. It is shown only once.</p>}
          <label>Your password<input name="password" type="password" required autoComplete="current-password" /></label>
          {recovery.error}
          <button className="btn" disabled={recovery.busy}>{user.hasRecoveryCode ? 'Make a new code' : 'Create a code'}</button>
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
