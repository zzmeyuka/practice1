import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

/** Modal drawer pattern — aligns with SaaS dialogs: crisp header divider + sticky actions. */

const emptyDraft = () => ({
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  deadline: '',
  assignedToId: '',
})

export default function TaskModal({ open, onClose, employees, initial, onSaved, loading }) {
  const { user } = useAuth()
  const [draft, setDraft] = useState(emptyDraft())
  const isAdmin = user?.role === 'admin'
  const isEmployee = user?.role === 'employee'
  const isCreate = !initial
  const canEditAssignee = isAdmin
  const canEditDeadline = isAdmin || (isEmployee && isCreate)
  const [activity, setActivity] = useState([])
  const [metaLoading, setMetaLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    if (initial) {
      setDraft({
        title: initial.title,
        description: initial.description || '',
        status: initial.status,
        priority: initial.priority,
        deadline: initial.deadline ? new Date(initial.deadline).toISOString().slice(0, 16) : '',
        assignedToId: initial.assignedToId || '',
      })
    } else {
      setDraft({
        ...emptyDraft(),
        assignedToId: isEmployee ? user?.id || '' : '',
      })
    }
  }, [open, initial, isEmployee, user?.id])

  useEffect(() => {
    if (!open || !initial?.id) {
      setActivity([])
      return
    }
    let active = true
    ;(async () => {
      setMetaLoading(true)
      try {
        const activityRes = await api(`/api/tasks/${initial.id}/activity`)
        if (!active) return
        setActivity(activityRes.activities || [])
      } catch (e) {
        toast.error(e.message || 'Failed to load task history')
      } finally {
        if (active) setMetaLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [open, initial?.id])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open && !loading) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onClose])

  if (!open) return null

  const patch = (k) => (e) =>
    setDraft((d) => ({
      ...d,
      [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      title: draft.title.trim(),
      description: draft.description,
      status: draft.status,
      priority: draft.priority,
    }
    if (canEditDeadline) payload.deadline = draft.deadline ? new Date(draft.deadline).toISOString() : null
    if (canEditAssignee) payload.assignedToId = draft.assignedToId || null
    onSaved(payload)
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 px-0 py-0 backdrop-blur-[1px] sm:items-center sm:p-8"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-dialog-title"
        className="flex max-h-[min(92vh,720px)] w-full max-w-[480px] flex-col overflow-hidden rounded-t-2xl border border-border bg-white shadow-float sm:rounded-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Issue</p>
            <h2 id="task-dialog-title" className="text-lg font-semibold tracking-tight text-slate-900">
              {initial ? 'Edit task' : 'Create task'}
            </h2>
          </div>
          <button
            type="button"
            className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">
          <form className="flex flex-1 flex-col overflow-hidden" onSubmit={handleSubmit}>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <label className="block">
                <span className="label-muted mb-1">Title</span>
                <input
                  required
                  className="input-field"
                  value={draft.title}
                  onChange={patch('title')}
                  placeholder="Short, actionable headline"
                />
              </label>

              <label className="block">
                <span className="label-muted mb-1">Description</span>
                <textarea rows={5} className="input-field min-h-[120px] resize-y" value={draft.description} onChange={patch('description')} />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="label-muted mb-1">Status</span>
                  <select className="select-field" value={draft.status} onChange={patch('status')}>
                    <option value="todo">Todo</option>
                    <option value="in_progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                </label>
                <label className="block">
                  <span className="label-muted mb-1">Priority</span>
                  <select className="select-field capitalize" value={draft.priority} onChange={patch('priority')}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="label-muted mb-1">Deadline</span>
                <input
                  type="datetime-local"
                  className="input-field"
                  value={draft.deadline}
                  onChange={patch('deadline')}
                  disabled={!canEditDeadline}
                />
                {!canEditDeadline && (
                  <p className="mt-1 text-xs text-slate-500">Only admins can set or change deadlines.</p>
                )}
              </label>

              <label className="block">
                <span className="label-muted mb-1">Assignee</span>
                <select className="select-field" value={draft.assignedToId} onChange={patch('assignedToId')} disabled={!canEditAssignee}>
                  <option value="">Unassigned</option>
                  {employees.map((e) => (
                    <option key={e.kedenHrEmployeeRef} value={e.kedenHrEmployeeRef}>
                      {e.displayName} · {e.organizationalUnit}
                    </option>
                  ))}
                </select>
                {!canEditAssignee && (
                  <p className="mt-1 text-xs text-slate-500">Only admins can assign tasks to employees.</p>
                )}
              </label>

              {!!initial?.id && (
                <section className="space-y-2 rounded-lg border border-border bg-slate-50/60 p-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Change history</h3>
                  <ul className="space-y-2">
                    {metaLoading && activity.length === 0 && <li className="text-xs text-slate-500">Loading history...</li>}
                    {!metaLoading &&
                      activity.map((a) => (
                        <li key={a.id} className="rounded-md border border-border bg-white p-2.5 text-xs text-slate-700">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{a.summary}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">{a.roleAtTime}</span>
                          </div>
                          {(a.field || a.fromValue || a.toValue) && (
                            <p className="mt-1 text-[11px] text-slate-500">
                              {a.field || 'field'}: {a.fromValue ?? 'empty'} &rarr; {a.toValue ?? 'empty'}
                            </p>
                          )}
                        </li>
                      ))}
                    {!metaLoading && activity.length === 0 && <li className="text-xs text-slate-500">No changes tracked yet.</li>}
                  </ul>
                </section>
              )}
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-border bg-white px-6 py-4">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="btn-primary min-w-[7.5rem]" disabled={loading}>
                {loading ? 'Saving…' : 'Save changes'}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </div>
  )
}
