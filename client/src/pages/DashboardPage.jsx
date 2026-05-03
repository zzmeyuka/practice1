import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api.js'

/** Aggregated operational health — layout follows SaaS KPI rows + swimlanes. */

function StatCard({ title, value, hint, accent }) {
  return (
    <div className="card flex gap-4 p-5">
      <div className={`mt-0.5 h-10 w-1 shrink-0 rounded-full ${accent}`} aria-hidden />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs leading-relaxed text-slate-500">{hint}</p>}
      </div>
    </div>
  )
}

function PriorityPill({ priority }) {
  const map = {
    high: 'bg-red-50 text-red-700 ring-red-200',
    medium: 'bg-amber-50 text-amber-800 ring-amber-200',
    low: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  }
  const cls = map[priority] || map.medium
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ring-inset ${cls}`}>
      {priority}
    </span>
  )
}

function isTaskOverdue(task) {
  if (!task.deadline || task.status === 'done') return false
  return new Date(task.deadline).getTime() < Date.now()
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      try {
        const res = await api('/api/dashboard/stats')
        if (active) setData(res)
      } catch (e) {
        toast.error(e.message)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-28 animate-pulse bg-surface-subtle" />
          ))}
        </div>
        <div className="card h-72 animate-pulse bg-surface-subtle" />
      </div>
    )
  }

  if (!data) return null

  const { stats, tasksGroupedByStatus } = data
  const overdueTasks = tasksGroupedByStatus.flatMap((group) => group.tasks).filter(isTaskOverdue)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Overview</p>
          <p className="mt-1 text-sm text-slate-600">
            Pulse on backlog health — same aggregates power executive readouts downstream.
          </p>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total tasks" value={stats.totalTasks} accent="bg-slate-400" />
        <StatCard title="Completed" value={stats.completedTasks} hint="Marked done across all teams." accent="bg-emerald-500" />
        <StatCard title="Overdue" value={stats.overdueTasks} hint="Open items whose deadline passed." accent="bg-amber-500" />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Work by status</h2>
            <p className="text-sm text-slate-500">Sample of up to 100 issues per lane (mirrors board density).</p>
          </div>
        </div>
        <div className="grid gap-4 xl:grid-cols-4">
          <section className="kanban-column overflow-hidden border border-red-200">
            <header className="flex items-center justify-between border-b border-red-200 bg-red-50 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-red-700">Overdue deadlines</span>
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-red-700">
                {overdueTasks.length}
              </span>
            </header>
            <ul className="flex flex-col gap-2 p-3">
              {overdueTasks.map((task) => (
                <li key={`overdue-${task.id}`} className="card border-red-200 bg-red-50/40 p-3 shadow-shell transition hover:border-red-300 hover:shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium leading-snug text-red-800">{task.title}</p>
                    <PriorityPill priority={task.priority} />
                  </div>
                  <p className="mt-2 text-xs text-red-700">
                    <span className="font-semibold text-red-800">Assignee: </span>
                    {task.assignedTo?.name ?? 'Unassigned'}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-red-800">
                    Deadline: {new Date(task.deadline).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </li>
              ))}
              {overdueTasks.length === 0 && (
                <li className="rounded-lg border border-dashed border-red-200 py-10 text-center text-xs text-red-400">
                  No overdue tasks
                </li>
              )}
            </ul>
          </section>
          {tasksGroupedByStatus.map((group) => (
            <section key={group.status} className="kanban-column overflow-hidden">
              <header className="flex items-center justify-between border-b border-border bg-white px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {group.status.replace('_', ' ')}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
                  {group.count}
                </span>
              </header>
              <ul className="flex flex-col gap-2 p-3">
                {group.tasks.map((task) => (
                  <li key={task.id} className="card border-slate-200/90 p-3 shadow-shell transition hover:border-border-strong hover:shadow-card">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug text-slate-900">{task.title}</p>
                      <div className="flex items-center gap-1.5">
                        {isTaskOverdue(task) && (
                          <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-700 ring-1 ring-inset ring-red-200">
                            Overdue
                          </span>
                        )}
                        <PriorityPill priority={task.priority} />
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-600">Assignee: </span>
                      {task.assignedTo?.name ?? 'Unassigned'}
                    </p>
                  </li>
                ))}
                {group.tasks.length === 0 && (
                  <li className="rounded-lg border border-dashed border-border py-10 text-center text-xs text-slate-400">
                    No issues in this lane
                  </li>
                )}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </div>
  )
}
