import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api.js'

function StatTile({ title, value, color }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <p className={`mt-2 text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  )
}

export default function ManagerAnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({ totals: { closed: 0, remaining: 0, overdue: 0 }, perUser: [] })

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      try {
        const res = await api('/api/dashboard/manager-analytics')
        if (active) setData(res)
      } catch (e) {
        toast.error(e.message || 'Failed to load manager analytics')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const maxTotal = useMemo(() => Math.max(1, ...data.perUser.map((u) => u.total || 0)), [data.perUser])

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        <StatTile title="Closed tasks" value={data.totals.closed} color="text-emerald-600" />
        <StatTile title="Remaining tasks" value={data.totals.remaining} color="text-slate-800" />
        <StatTile title="Overdue tasks" value={data.totals.overdue} color="text-red-600" />
      </section>

      <section className="card p-4">
        <h2 className="text-sm font-semibold text-slate-900">Team productivity chart</h2>
        <p className="mt-1 text-xs text-slate-500">Closed, remaining and overdue tasks per user.</p>

        <div className="mt-4 space-y-4">
          {loading && <p className="text-xs text-slate-500">Loading analytics...</p>}
          {!loading &&
            data.perUser.map((row) => (
              <div key={row.userId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {row.name} <span className="text-slate-400">({row.role})</span>
                  </span>
                  <span className="text-slate-500">Total: {row.total}</span>
                </div>
                <div className="flex h-3 overflow-hidden rounded bg-slate-100">
                  <div className="bg-emerald-500" style={{ width: `${(row.closed / maxTotal) * 100}%` }} title={`Closed: ${row.closed}`} />
                  <div className="bg-slate-400" style={{ width: `${(row.remaining / maxTotal) * 100}%` }} title={`Remaining: ${row.remaining}`} />
                  <div className="bg-red-500" style={{ width: `${(row.overdue / maxTotal) * 100}%` }} title={`Overdue: ${row.overdue}`} />
                </div>
                <div className="flex gap-3 text-[11px] text-slate-500">
                  <span className="text-emerald-600">Closed: {row.closed}</span>
                  <span>Remaining: {row.remaining}</span>
                  <span className="text-red-600">Overdue: {row.overdue}</span>
                </div>
              </div>
            ))}
          {!loading && data.perUser.length === 0 && <p className="text-xs text-slate-500">No analytics data yet.</p>}
        </div>
      </section>
    </div>
  )
}
