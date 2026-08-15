import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'
import { Logo } from './icons'

/**
 * Email/password sign-in and sign-up card — Dime skin. Toggles between the two
 * modes. Shown to unauthenticated users.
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
      <div className="grid min-h-screen place-items-center p-4">
        <div className="glass max-w-md p-6">
          <h1 className="mb-2 text-lg font-bold text-highlight">Supabase not configured</h1>
          <p className="text-sm text-muted">
            Copy <code className="text-text">.env.example</code> to{' '}
            <code className="text-text">.env</code> and add your{' '}
            <code className="text-text">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-text">VITE_SUPABASE_ANON_KEY</code>, then restart
            the dev server. See <code className="text-text">README.md</code>.
          </p>
        </div>
      </div>
    )
  }

  const field = 'w-full rounded-xl border border-border bg-bg2 px-3 py-2 text-text outline-none transition-colors focus:border-dime/60 focus:ring-2 focus:ring-dime/25'

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo size={52} />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Dime · Trading Record</h1>
            <p className="mt-1 text-sm text-muted">
              {mode === 'signin' ? 'Sign in to your ledger.' : 'Create an account.'}
            </p>
          </div>
        </div>

        <div className="glass p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1 block text-sm text-muted">Email</label>
              <input id="email" type="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm text-muted">Password</label>
              <input id="password" type="password" required minLength={6} value={password}
                onChange={(e) => setPassword(e.target.value)} className={field} />
            </div>
            {status && (
              <p className={`text-sm ${status.type === 'error' ? 'text-loss' : 'text-profit'}`}>
                {status.msg}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn-primary w-full cursor-pointer disabled:opacity-50">
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          </form>
          <button
            type="button"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setStatus(null) }}
            className="mt-4 w-full cursor-pointer text-center text-sm text-muted transition-colors hover:text-text"
          >
            {mode === 'signin' ? "No account? Sign up" : 'Have an account? Sign in'}
          </button>
        </div>
      </div>
    </div>
  )
}
