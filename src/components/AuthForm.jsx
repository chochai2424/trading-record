import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'

/**
 * Email/password sign-in and sign-up card. Toggles between the two modes.
 * Shown to unauthenticated users.
 */
export default function AuthForm() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState(null) // { type, msg }
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus(null)
    setBusy(true)
    const fn = mode === 'signin' ? signIn : signUp
    const { error } = await fn(email, password)
    setBusy(false)
    if (error) {
      setStatus({ type: 'error', msg: error.message })
    } else if (mode === 'signup') {
      setStatus({ type: 'ok', msg: 'Account created. Check your email to confirm, then sign in.' })
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto mt-24 max-w-md rounded-xl border border-highlight/40 bg-surface p-6">
        <h1 className="mb-2 text-lg font-semibold text-highlight">Supabase not configured</h1>
        <p className="text-sm text-muted">
          Copy <code className="text-text">.env.example</code> to{' '}
          <code className="text-text">.env</code> and add your{' '}
          <code className="text-text">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-text">VITE_SUPABASE_ANON_KEY</code>, then restart
          the dev server. See <code className="text-text">README.md</code>.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto mt-24 max-w-md rounded-xl border border-border bg-surface p-6">
      <h1 className="mb-1 text-xl font-semibold">Trading Record</h1>
      <p className="mb-6 text-sm text-muted">
        {mode === 'signin' ? 'Sign in to your ledger.' : 'Create an account.'}
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm text-muted">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/40"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm text-muted">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/40"
          />
        </div>
        {status && (
          <p className={`text-sm ${status.type === 'error' ? 'text-loss' : 'text-profit'}`}>
            {status.msg}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full cursor-pointer rounded-lg bg-accent px-4 py-2 font-medium text-white transition-colors hover:bg-accent/90 disabled:opacity-50"
        >
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
        </button>
      </form>
      <button
        type="button"
        onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setStatus(null) }}
        className="mt-4 w-full cursor-pointer text-center text-sm text-muted hover:text-text"
      >
        {mode === 'signin' ? "No account? Sign up" : 'Have an account? Sign in'}
      </button>
    </div>
  )
}
