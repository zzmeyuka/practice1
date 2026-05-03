import { prisma } from '../lib/db.js'

/**
 * Dashboard aggregates — for large datasets move to cached materialized views or Redis.
 */
export async function getDashboardStats(req, res) {
  const now = new Date()
  const baseWhere = req.user?.role === 'employee' ? { assignedToId: req.user.id } : {}

  const [total, completed, overdue, grouped] = await Promise.all([
    prisma.task.count({ where: baseWhere }),
    prisma.task.count({ where: { ...baseWhere, status: 'done' } }),
    prisma.task.count({
      where: {
        ...baseWhere,
        status: { not: 'done' },
        deadline: { lt: now },
      },
    }),
    prisma.task.groupBy({
      by: ['status'],
      where: baseWhere,
      _count: { _all: true },
    }),
  ])

  const byStatus = grouped.reduce((acc, row) => {
    acc[row.status] = row._count._all
    return acc
  }, {})

  const tasksGrouped = ['todo', 'in_progress', 'done'].map((status) => ({
    status,
    tasks: [], // hydrated below in parallel for UI convenience
    count: byStatus[status] ?? 0,
  }))

  const buckets = await Promise.all(
    ['todo', 'in_progress', 'done'].map((status) =>
      prisma.task.findMany({
        where: { ...baseWhere, status },
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
        },
      }),
    ),
  )

  tasksGrouped.forEach((g, i) => {
    g.tasks = buckets[i]
  })

  return res.json({
    stats: {
      totalTasks: total,
      completedTasks: completed,
      overdueTasks: overdue,
    },
    tasksGroupedByStatus: tasksGrouped,
  })
}

export async function getManagerAnalytics(req, res) {
  const users = await prisma.user.findMany({
    where: { role: { in: ['employee', 'manager', 'admin'] } },
    select: { id: true, name: true, role: true, department: true },
    orderBy: { name: 'asc' },
  })
  const now = new Date()

  const analytics = await Promise.all(
    users.map(async (user) => {
      const [done, open, overdue, total] = await Promise.all([
        prisma.task.count({ where: { assignedToId: user.id, status: 'done' } }),
        prisma.task.count({ where: { assignedToId: user.id, status: { not: 'done' } } }),
        prisma.task.count({
          where: { assignedToId: user.id, status: { not: 'done' }, deadline: { lt: now } },
        }),
        prisma.task.count({ where: { assignedToId: user.id } }),
      ])
      return {
        userId: user.id,
        name: user.name,
        role: user.role,
        department: user.department,
        total,
        closed: done,
        remaining: open,
        overdue,
      }
    }),
  )

  return res.json({
    totals: {
      closed: analytics.reduce((sum, row) => sum + row.closed, 0),
      remaining: analytics.reduce((sum, row) => sum + row.remaining, 0),
      overdue: analytics.reduce((sum, row) => sum + row.overdue, 0),
    },
    perUser: analytics,
  })
}
