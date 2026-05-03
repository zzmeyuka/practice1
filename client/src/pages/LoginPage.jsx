import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

/** Auth surface — elevated left rail evokes commercial SaaS marketing + app split. */

export default function LoginPage() {
  const { loginWithTokenPayload } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await api('/api/auth/login', { method: 'POST', body: { email, password } })
      await loginWithTokenPayload(data)
      toast.success(`Welcome back, ${data.user.name}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_460px]">
      <aside className="relative hidden overflow-hidden bg-surface-inverse lg:flex">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(1200px_600px_at_20%_-10%,rgba(37,99,235,0.35),transparent),radial-gradient(900px_500px_at_110%_20%,rgba(14,165,233,0.22),transparent)]"
        />
        <div className="relative z-10 flex w-full flex-col justify-between p-12 text-white">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-lg font-semibold backdrop-blur">K</div>
              <div>
                <p className="text-sm font-semibold">Keden · Internal workspace</p>
                <p className="text-xs text-slate-300">Shipped by Codecraft Task Management System</p>
              </div>
            </div>
            <blockquote className="mt-14 max-w-md text-[15px] leading-relaxed text-slate-100">
              “Purpose-built task intelligence for regulated operations — dashboards, audits, HR hooks, without the noise.”
            </blockquote>
          </div>
          <div className="grid gap-2 text-[11px] uppercase tracking-[0.2em] text-slate-400">
            <span>Roles · SLA · Departments</span>
            <span>REST · Postgres · JWT</span>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-[400px]">
          <header className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Authenticate</p>
            <h1 className="mt-3 text-[1.85rem] font-semibold tracking-tight text-slate-900">Sign in</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Use seeded Keden accounts (<span className="font-mono text-xs text-slate-700">demo12345</span>) or self-register as an employee.
            </p>
          </header>

          <form onSubmit={onSubmit} className="card space-y-5 p-7 shadow-shell">
            <label className="block">
              <span className="label-muted mb-1">Email</span>
              <input
                className="input-field"
                autoComplete="email"
                type="email"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.local"
              />
            </label>

            <label className="block">
              <span className="label-muted mb-1">Password</span>
              <input
                className="input-field"
                type="password"
                autoComplete="current-password"
                value={password}
                required
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <button type="submit" disabled={loading} className="btn-primary mt-6 w-full py-3 text-[15px]">
              {loading ? 'Signing in…' : 'Continue'}
            </button>

            <p className="text-center text-[13px] text-slate-600">
              New employee?{' '}
              <Link className="font-semibold text-brand hover:text-brand-hover" to="/register">
                Create workspace profile
              </Link>
            </p>
          </form>
          <p className="mt-10 text-center text-[11px] text-slate-400">Restricted to authorized Keden personnel · Internal use only</p>
        </div>
      </main>
    </div>
  )
}
