import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

/**
 * Sidebar + header layout — mimics SaaS workspaces (narrow rail, airy content).
 * Tokens live in Tailwind.theme + `.card` helpers for consistent hierarchy.
 */

function IconLayout({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="8" height="8" rx="1.5" />
      <rect x="13" y="3" width="8" height="5" rx="1.5" />
      <rect x="13" y="10" width="8" height="11" rx="1.5" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" />
    </svg>
  )
}

function IconBoard({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7h16M8 11h12M12 15h8M16 19h4" strokeLinecap="round" />
      <circle cx="5" cy="7" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  )
}

function navLinkClass(isActive) {
  return [
    'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-brand-soft text-brand shadow-shell'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  ].join(' ')
}

function pageHeading(pathname) {
  if (pathname.startsWith('/manager-analytics')) {
    return { title: 'Manager analytics', subtitle: 'Performance overview across assignees and deadlines.' }
  }
  if (pathname.startsWith('/tasks')) {
    return { title: 'Tasks', subtitle: 'Plan, filter, and move work across the board.' }
  }
  return { title: 'Dashboard', subtitle: 'Key metrics and work in flight across Keden.' }
}

export default function Shell() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const { title, subtitle } = pageHeading(location.pathname)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true
    const loadNotifications = async () => {
      try {
        const res = await api('/api/notifications')
        if (!active) return
        setNotifications(res.notifications || [])
        setUnreadCount(res.unreadCount || 0)
      } catch {
        // silent; keep shell resilient even if notifications endpoint is unavailable
      }
    }
    loadNotifications()
    const id = window.setInterval(loadNotifications, 15000)

    const token = window.localStorage.getItem('codecraft_jwt')
    let eventSource
    if (token) {
      const base = import.meta.env.VITE_API_BASE || ''
      const streamUrl = `${base}/api/notifications/stream?token=${encodeURIComponent(token)}`
      eventSource = new EventSource(streamUrl)

      eventSource.addEventListener('notification', (event) => {
        if (!active) return
        try {
          const payload = JSON.parse(event.data)
          setNotifications((prev) => [payload, ...prev].slice(0, 20))
          setUnreadCount((prev) => prev + 1)
          if (typeof window !== 'undefined' && 'Notification' in window) {
            if (Notification.permission === 'default') {
              Notification.requestPermission()
            }
            if (Notification.permission === 'granted') {
              new Notification(payload.title, { body: payload.message })
            }
          }
        } catch {
          // ignore malformed SSE payload
        }
      })

      eventSource.onerror = () => {
        // handle reconnect automatically via EventSource
      }
    }

    return () => {
      active = false
      window.clearInterval(id)
      if (eventSource) eventSource.close()
    }
  }, [])

  const markAllRead = async () => {
    try {
      await api('/api/notifications/read-all', { method: 'POST' })
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      toast.success('Notifications marked as read')
    } catch (e) {
      toast.error(e.message || 'Failed to update notifications')
    }
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-border bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-sm font-bold text-white shadow-shell">
            K
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-900">Keden Tasks</p>
            <p className="truncate text-xs text-slate-500">Codecraft · Internal</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <NavLink to="/dashboard" className={({ isActive }) => navLinkClass(isActive)}>
            <IconLayout className="h-[18px] w-[18px] text-slate-500 group-hover:text-slate-700" />
            Dashboard
          </NavLink>
          <NavLink to="/tasks" className={({ isActive }) => navLinkClass(isActive)}>
            <IconBoard className="h-[18px] w-[18px] text-slate-500 group-hover:text-slate-700" />
            Task board
          </NavLink>
          {user?.role === 'manager' && (
            <NavLink to="/manager-analytics" className={({ isActive }) => navLinkClass(isActive)}>
              <IconLayout className="h-[18px] w-[18px] text-slate-500 group-hover:text-slate-700" />
              Manager analytics
            </NavLink>
          )}
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 hover:border-border hover:bg-surface-muted">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
              {user?.name?.charAt(0) ?? '?'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{user?.name}</p>
              <p className="truncate text-xs capitalize text-slate-500">{user?.role}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.department}</p>
            </div>
          </div>
          <button type="button" className="btn-secondary mt-2 w-full" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile strip — compact nav */}
        <div className="flex items-center gap-2 border-b border-border bg-white px-4 py-3 lg:hidden">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              [`rounded-md px-3 py-1.5 text-sm font-medium`, isActive ? 'bg-brand-soft text-brand' : 'text-slate-600'].join(
                ' ',
              )
            }
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/tasks"
            className={({ isActive }) =>
              [`rounded-md px-3 py-1.5 text-sm font-medium`, isActive ? 'bg-brand-soft text-brand' : 'text-slate-600'].join(
                ' ',
              )
            }
          >
            Tasks
          </NavLink>
          {user?.role === 'manager' && (
            <NavLink
              to="/manager-analytics"
              className={({ isActive }) =>
                [`rounded-md px-3 py-1.5 text-sm font-medium`, isActive ? 'bg-brand-soft text-brand' : 'text-slate-600'].join(' ')
              }
            >
              Analytics
            </NavLink>
          )}
          <button type="button" className="btn-ghost ml-auto text-xs" onClick={logout}>
            Sign out
          </button>
        </div>

        <header className="border-b border-border bg-white/90 px-6 py-5 backdrop-blur supports-[backdrop-filter]:bg-white/75 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <nav className="mb-2 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-medium text-slate-600">Keden</span>
                <span className="text-slate-300">/</span>
                <span className="font-medium text-slate-700 capitalize">{title}</span>
              </nav>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[1.65rem]">{title}</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="relative">
                <button
                  type="button"
                  className="relative rounded-lg border border-border bg-white px-3 py-2 text-slate-600 hover:bg-slate-50"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0h6z" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 z-20 mt-2 w-[320px] rounded-lg border border-border bg-white p-3 shadow-float">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">Notifications</p>
                      <button type="button" className="text-xs text-brand hover:underline" onClick={markAllRead}>
                        Mark all read
                      </button>
                    </div>
                    <ul className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <li key={n.id} className={`rounded-md border p-2 ${n.isRead ? 'border-border bg-white' : 'border-red-200 bg-red-50/40'}`}>
                          <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                          <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                        </li>
                      ))}
                      {notifications.length === 0 && <li className="text-xs text-slate-500">No notifications yet.</li>}
                    </ul>
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-dashed border-border bg-surface-muted px-3 py-2 text-right text-[11px] text-slate-500">
                Signed in as
                <div className="text-sm font-medium text-slate-800">{user?.email}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 bg-surface-muted p-6 sm:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
