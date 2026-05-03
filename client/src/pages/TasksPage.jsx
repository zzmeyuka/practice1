import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import TaskModal from '../components/TaskModal.jsx'

/**
 * Board view — toolbar + swimlanes evoke Jira “columns”, cards stay compact like Notion database rows.
 */

const statuses = ['todo', 'in_progress', 'done']
const priorities = ['low', 'medium', 'high']

function isTaskOverdue(task) {
  if (!task.deadline || task.status === 'done') return false
  return new Date(task.deadline).getTime() < Date.now()
}

function PriorityPill({ priority }) {
  const map = {
    high: 'bg-red-50 text-red-700 ring-red-100',
    medium: 'bg-amber-50 text-amber-800 ring-amber-100',
    low: 'bg-slate-100 text-slate-700 ring-slate-200',
  }
  const cls = map[priority] || map.low
  return (
    <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ring-inset ${cls}`}>{priority}</span>
  )
}

export default function TasksPage() {
  const { isManagerOrAdmin } = useAuth()
  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ status: '', priority: '', assignedUserId: '' })
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)

  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (filters.status) p.set('status', filters.status)
    if (filters.priority) p.set('priority', filters.priority)
    if (filters.assignedUserId) p.set('assignedUserId', filters.assignedUserId)
    const qs = p.toString()
    return qs ? `?${qs}` : ''
  }, [filters])

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const [tasksRes, kedenRes] = await Promise.all([
        api(`/api/tasks${query}`),
        api('/api/keden/employees'),
      ])
      setTasks(tasksRes.tasks || [])
      setEmployees(kedenRes.employees || [])
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    reload()
  }, [reload])

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (task) => {
    setEditing(task)
    setModalOpen(true)
  }

  const closeModal = () => {
    if (saving) return
    setModalOpen(false)
    setEditing(null)
  }

  const saveTask = async (payload) => {
    setSaving(true)
    try {
      if (editing) {
        await api(`/api/tasks/${editing.id}`, {
          method: 'PATCH',
          body: payload,
        })
        toast.success('Task updated')
      } else {
        await api('/api/tasks', { method: 'POST', body: payload })
        toast.success('Task created')
      }
      setModalOpen(false)
      setEditing(null)
      await reload()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const removeTask = async (task) => {
    if (!isManagerOrAdmin) {
      toast.error('Managers and admins can delete tasks')
      return
    }
    const ok = window.confirm(`Delete “${task.title}”?`)
    if (!ok) return
    try {
      await api(`/api/tasks/${task.id}`, { method: 'DELETE' })
      toast.success('Task removed')
      await reload()
    } catch (e) {
      toast.error(e.message || 'Forbidden')
    }
  }

  const grouped = statuses.map((status) => ({
    status,
    items: tasks.filter((t) => t.status === status),
  }))
  const overdueItems = tasks.filter(isTaskOverdue)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="card flex flex-wrap items-center gap-4 p-4 shadow-shell">
          <div className="grid w-full gap-3 sm:auto-cols-fr sm:grid-flow-col lg:w-auto lg:min-w-0 lg:flex-1">
            <label className="min-w-[140px]">
              <span className="label-muted mb-1">Status</span>
              <select
                className="select-field"
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
              >
                <option value="">Any</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-[140px]">
              <span className="label-muted mb-1">Priority</span>
              <select
                className="select-field capitalize"
                value={filters.priority}
                onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
              >
                <option value="">Any</option>
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-[200px] sm:col-span-2 lg:col-span-1">
              <span className="label-muted mb-1">Assignee</span>
              <select
                className="select-field"
                value={filters.assignedUserId}
                onChange={(e) => setFilters((f) => ({ ...f, assignedUserId: e.target.value }))}
              >
                <option value="">Anyone</option>
                {employees.map((e) => (
                  <option key={e.kedenHrEmployeeRef} value={e.kedenHrEmployeeRef}>
                    {e.displayName}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <button type="button" className="btn-primary shrink-0" onClick={openCreate}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New task
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs text-slate-500">
        <span
          className={`inline-flex h-2 w-2 rounded-full ${loading ? 'animate-pulse bg-amber-400' : 'bg-emerald-500'}`}
          aria-hidden
        />
        {loading ? <span>Synchronizing with server…</span> : <span>{tasks.length} issues in view</span>}
      </div>

      <section className="grid gap-4 xl:grid-cols-4">
        <div className="kanban-column border border-red-200">
          <header className="flex items-center justify-between border-b border-red-200 bg-red-50 px-4 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-red-700">Overdue deadlines</span>
            <span className="tabular-nums text-xs font-semibold text-red-700">{overdueItems.length}</span>
          </header>
          <ul className="flex flex-col gap-2 p-3">
            {overdueItems.map((task) => (
              <li
                key={`overdue-${task.id}`}
                role="button"
                tabIndex={0}
                className="card group cursor-pointer border-red-200 bg-red-50/40 p-3 shadow-shell transition hover:-translate-y-[1px] hover:border-red-300 hover:shadow-card"
                onClick={() => openEdit(task)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openEdit(task)
                  }
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-left text-sm font-semibold leading-snug text-red-800">{task.title}</span>
                  <PriorityPill priority={task.priority} />
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-red-700/90">{task.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-red-200/70 pt-2 text-[11px] text-red-700">
                  <span>{task.assignedTo ? task.assignedTo.name : 'Unassigned'}</span>
                  {task.deadline && (
                    <time dateTime={task.deadline} className="font-semibold text-red-800">
                      {new Date(task.deadline).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>
                  )}
                </div>
              </li>
            ))}
            {overdueItems.length === 0 && (
              <li className="rounded-lg border border-dashed border-red-200 py-12 text-center text-xs text-red-400">
                No overdue tasks right now
              </li>
            )}
          </ul>
        </div>
        {grouped.map((lane) => (
          <div key={lane.status} className="kanban-column">
            <header className="flex items-center justify-between border-b border-border bg-white px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {lane.status.replace('_', ' ')}
              </span>
              <span className="tabular-nums text-xs font-semibold text-slate-600">{lane.items.length}</span>
            </header>
            <ul className="flex flex-col gap-2 p-3">
              {lane.items.map((task) => (
                <li
                  key={task.id}
                  role="button"
                  tabIndex={0}
                  className="card group cursor-pointer border-slate-200/90 p-3 shadow-shell transition hover:-translate-y-[1px] hover:border-border-strong hover:shadow-card"
                  onClick={() => openEdit(task)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openEdit(task)
                    }
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-left text-sm font-semibold leading-snug text-slate-900 group-hover:text-brand">{task.title}</span>
                    <div className="flex items-center gap-1.5">
                      {isTaskOverdue(task) && (
                        <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-700 ring-1 ring-inset ring-red-200">
                          Overdue
                        </span>
                      )}
                      <PriorityPill priority={task.priority} />
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{task.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-2 text-[11px] text-slate-500">
                    <span>{task.assignedTo ? task.assignedTo.name : 'Unassigned'}</span>
                    {task.deadline && (
                      <time dateTime={task.deadline} className="font-medium text-slate-600">
                        {new Date(task.deadline).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </time>
                    )}
                    {isManagerOrAdmin && (
                      <button
                        type="button"
                        className="btn-danger-ghost ml-auto"
                        onClick={(event) => {
                          event.stopPropagation()
                          removeTask(task)
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
              {lane.items.length === 0 && (
                <li className="rounded-lg border border-dashed border-border py-12 text-center text-xs text-slate-400">
                  Drag work here once DnD ships — filters may hide cards.
                </li>
              )}
            </ul>
          </div>
        ))}
      </section>

      <TaskModal open={modalOpen} loading={saving} employees={employees} initial={editing} onClose={closeModal} onSaved={saveTask} />
    </div>
  )
}
