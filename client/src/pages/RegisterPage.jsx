import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

/** Self-service onboarding mirrors enterprise IdP placeholders on the rails. */

export default function RegisterPage() {
  const navigate = useNavigate()
  const { loginWithTokenPayload } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'IT',
  })
  const [loading, setLoading] = useState(false)

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await api('/api/auth/register', { method: 'POST', body: form })
      await loginWithTokenPayload(data)
      toast.success(`Account ready — hello ${data.user.name}`)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_480px]">
      <aside className="relative order-2 hidden bg-surface-inverse lg:flex">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(1000px_480px_at_85%_-5%,rgba(37,99,235,0.32),transparent),radial-gradient(700px_400px_at_20%_100%,rgba(14,165,233,0.18),transparent)]"
        />
        <div className="relative flex w-full flex-col justify-between p-12 text-white">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Provisioning</p>
            <p className="max-w-md text-lg font-medium leading-snug text-slate-50">
              Self-serve onboarding keeps IT lean while seeded managers retain elevated controls.
            </p>
          </div>
          <ul className="space-y-2 text-sm text-slate-300">
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Default role · employee until HR promotion
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Department tags align with backlog filters & mock HR payloads
            </li>
          </ul>
        </div>
      </aside>

      <main className="order-1 flex flex-col justify-center px-5 py-12 sm:px-10 lg:order-2 lg:px-16">
        <div className="mx-auto w-full max-w-[440px]">
          <header className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">New member</p>
            <h1 className="mt-3 text-[1.85rem] font-semibold tracking-tight text-slate-900">Join the workspace</h1>
            <p className="mt-2 text-sm text-slate-600">
              Provisioned instantly as employee — escalate via manager tooling when policy allows.
            </p>
          </header>

          <form onSubmit={onSubmit} className="card space-y-4 p-7 shadow-shell">
            {['name', 'email', 'password'].map((field) => (
              <label key={field} className="block">
                <span className="label-muted mb-1">{field === 'password' ? 'Password' : field === 'email' ? 'Email' : 'Full name'}</span>
                <input
                  className="input-field"
                  type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                  autoComplete={
                    field === 'password' ? 'new-password' : field === 'email' ? 'email' : 'name'
                  }
                  required
                  value={form[field]}
                  minLength={field === 'password' ? 8 : undefined}
                  onChange={update(field)}
                />
              </label>
            ))}

            <label className="block">
              <span className="label-muted mb-1">Department</span>
              <select className="select-field capitalize" value={form.department} onChange={update('department')}>
                <option>IT</option>
                <option>Logistics</option>
                <option>Management</option>
              </select>
            </label>

            <button type="submit" disabled={loading} className="btn-primary mt-4 w-full py-3">
              {loading ? 'Provisioning…' : 'Create employee profile'}
            </button>

            <p className="text-center text-[13px] text-slate-600">
              Already invited?{' '}
              <Link className="font-semibold text-brand hover:text-brand-hover" to="/login">
                Switch to login
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  )
}
