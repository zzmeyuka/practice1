import { prisma } from '../lib/db.js'
import { createTaskSchema, updateTaskSchema } from '../lib/validators.js'
import { logInfo } from '../lib/logger.js'
import { sendNotification } from '../lib/notificationBus.js'

/**
 * Task REST layer — filtering via query mirrors common list APIs; pagination can be appended with skip/take.
 */

function deadlineToDate(value) {
  if (value === undefined || value === null || value === '') return undefined
  return new Date(value)
}

function asString(value) {
  if (value === undefined || value === null) return null
  if (value instanceof Date) return value.toISOString()
  return String(value)
}

async function writeActivity({
  taskId,
  actorId,
  roleAtTime,
  action,
  field = null,
  fromValue = null,
  toValue = null,
  summary,
}) {
  await prisma.taskActivity.create({
    data: {
      taskId,
      actorId,
      roleAtTime,
      action,
      field,
      fromValue: asString(fromValue),
      toValue: asString(toValue),
      summary,
    },
  })
}

function canAccessTask(task, user) {
  if (!task) return false
  if (user?.role === 'employee') return task.assignedToId === user.id
  return true
}

export async function listTasks(req, res, next) {
  const { status, priority, assignedUserId } = req.query
  const where = {}
  const isEmployee = req.user?.role === 'employee'

  if (isEmployee) {
    // Employees only see tasks explicitly assigned to them.
    where.assignedToId = req.user.id
  }
  if (status && typeof status === 'string') where.status = status
  if (priority && typeof priority === 'string') where.priority = priority
  if (!isEmployee && assignedUserId && typeof assignedUserId === 'string') where.assignedToId = assignedUserId

  const tasks = await prisma.task.findMany({
    where,
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    include: {
      assignedTo: {
        select: { id: true, name: true, email: true, department: true },
      },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  })
  return res.json({ tasks })
}

export async function getTask(req, res) {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, department: true } },
      createdBy: { select: { id: true, name: true } },
      comments: {
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true, role: true } },
        },
      },
      activities: {
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { id: true, name: true, role: true } },
        },
      },
    },
  })
  if (!task) return res.status(404).json({ error: 'Task not found' })
  if (!canAccessTask(task, req.user)) {
    return res.status(403).json({ error: 'Insufficient permissions' })
  }
  return res.json(task)
}

export async function createTask(req, res, next) {
  const parsed = createTaskSchema.safeParse(req.body)
  if (!parsed.success) return next(parsed.error)

  const isAdmin = req.user?.role === 'admin'
  const isEmployee = req.user?.role === 'employee'
  const body = parsed.data
  const createAssignedToId = isAdmin ? (body.assignedToId ?? null) : isEmployee ? req.user.id : null
  const createDeadline = isAdmin || isEmployee ? (deadlineToDate(body.deadline) ?? null) : null

  if (createAssignedToId) {
    const u = await prisma.user.findUnique({ where: { id: createAssignedToId } })
    if (!u) {
      const err = new Error('Assigned user does not exist')
      err.status = 400
      return next(err)
    }
  }

  if (!isAdmin && req.user?.role === 'manager' && body.assignedToId !== undefined) {
    const err = new Error('Only admins can assign tasks to employees')
    err.status = 403
    return next(err)
  }
  if (!isAdmin && req.user?.role === 'manager' && body.deadline !== undefined) {
    const err = new Error('Only admins can set deadlines')
    err.status = 403
    return next(err)
  }
  if (isEmployee && body.assignedToId && body.assignedToId !== req.user.id) {
    const err = new Error('Employees can only create tasks assigned to themselves')
    err.status = 403
    return next(err)
  }

  const task = await prisma.task.create({
    data: {
      title: body.title,
      description: body.description ?? '',
      status: body.status ?? 'todo',
      priority: body.priority ?? 'medium',
      deadline: createDeadline,
      assignedToId: createAssignedToId,
      createdById: req.user.id,
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  })
  await writeActivity({
    taskId: task.id,
    actorId: req.user.id,
    roleAtTime: req.user.role,
    action: 'created',
    summary: `Task created by ${req.user.role}`,
  })
  let immediateNotification = null
  if (isAdmin && task.assignedToId) {
    immediateNotification = await prisma.notification.create({
      data: {
        userId: task.assignedToId,
        taskId: task.id,
        title: 'New task assigned',
        message: `Admin assigned you task: ${task.title}`,
      },
    })
    sendNotification(task.assignedToId, {
      id: immediateNotification.id,
      taskId: immediateNotification.taskId,
      title: immediateNotification.title,
      message: immediateNotification.message,
      isRead: immediateNotification.isRead,
      createdAt: immediateNotification.createdAt,
    })
  }
  logInfo('Task created', { taskId: task.id, createdBy: req.user.id })
  return res.status(201).json(task)
}

export async function updateTask(req, res, next) {
  const parsed = updateTaskSchema.safeParse(req.body)
  if (!parsed.success) return next(parsed.error)

  const existing = await prisma.task.findUnique({ where: { id: req.params.id } })
  if (!existing) return res.status(404).json({ error: 'Task not found' })
  if (!canAccessTask(existing, req.user)) {
    return res.status(403).json({ error: 'Insufficient permissions' })
  }

  const isAdmin = req.user?.role === 'admin'
  const isEmployee = req.user?.role === 'employee'
  const body = parsed.data

  if (!isAdmin && body.assignedToId !== undefined) {
    const err = new Error('Only admins can assign tasks to employees')
    err.status = 403
    return next(err)
  }
  if (!isAdmin && body.deadline !== undefined) {
    const err = new Error('Only admins can set deadlines')
    err.status = 403
    return next(err)
  }
  if (isEmployee && body.assignedToId !== undefined && body.assignedToId !== req.user.id) {
    const err = new Error('Employees cannot reassign tasks')
    err.status = 403
    return next(err)
  }

  if (body.assignedToId) {
    const u = await prisma.user.findUnique({ where: { id: body.assignedToId } })
    if (!u) {
      const err = new Error('Assigned user does not exist')
      err.status = 400
      return next(err)
    }
  }

  const data = {
    ...(body.title !== undefined && { title: body.title }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.status !== undefined && { status: body.status }),
    ...(body.priority !== undefined && { priority: body.priority }),
    ...(body.deadline !== undefined && { deadline: deadlineToDate(body.deadline) ?? null }),
    ...(body.assignedToId !== undefined && { assignedToId: body.assignedToId }),
  }

  const task = await prisma.task.update({
    where: { id: req.params.id },
    data,
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  })
  const changed = [
    ['title', existing.title, task.title],
    ['description', existing.description, task.description],
    ['status', existing.status, task.status],
    ['priority', existing.priority, task.priority],
    ['deadline', existing.deadline, task.deadline],
    ['assignedToId', existing.assignedToId, task.assignedToId],
  ].filter(([, from, to]) => asString(from) !== asString(to))

  if (changed.length === 0) {
    await writeActivity({
      taskId: task.id,
      actorId: req.user.id,
      roleAtTime: req.user.role,
      action: 'updated',
      summary: 'Task saved with no field changes',
    })
  } else {
    await Promise.all(
      changed.map(([field, from, to]) =>
        writeActivity({
          taskId: task.id,
          actorId: req.user.id,
          roleAtTime: req.user.role,
          action: 'updated',
          field,
          fromValue: from,
          toValue: to,
          summary: `${field} changed`,
        }),
      ),
    )
  }
  logInfo('Task updated', { taskId: task.id })
  return res.json(task)
}

export async function deleteTask(req, res) {
  const existing = await prisma.task.findUnique({ where: { id: req.params.id } })
  if (!existing) return res.status(404).json({ error: 'Task not found' })
  if (!canAccessTask(existing, req.user)) {
    return res.status(403).json({ error: 'Insufficient permissions' })
  }

  await writeActivity({
    taskId: existing.id,
    actorId: req.user.id,
    roleAtTime: req.user.role,
    action: 'deleted',
    summary: `Task deleted by ${req.user.role}`,
  })
  await prisma.task.delete({ where: { id: req.params.id } })
  logInfo('Task deleted', { taskId: req.params.id, by: req.user.id })
  return res.status(204).send()
}

export async function listTaskComments(req, res) {
  const task = await prisma.task.findUnique({ where: { id: req.params.id } })
  if (!task) return res.status(404).json({ error: 'Task not found' })
  if (!canAccessTask(task, req.user)) return res.status(403).json({ error: 'Insufficient permissions' })

  const comments = await prisma.taskComment.findMany({
    where: { taskId: task.id },
    orderBy: { createdAt: 'desc' },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  })
  return res.json({ comments })
}

export async function addTaskComment(req, res, next) {
  const task = await prisma.task.findUnique({ where: { id: req.params.id } })
  if (!task) return res.status(404).json({ error: 'Task not found' })
  if (!canAccessTask(task, req.user)) return res.status(403).json({ error: 'Insufficient permissions' })

  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
  if (!content) {
    const err = new Error('Comment content is required')
    err.status = 400
    return next(err)
  }

  const comment = await prisma.taskComment.create({
    data: {
      taskId: task.id,
      authorId: req.user.id,
      roleAtTime: req.user.role,
      content,
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  })
  await writeActivity({
    taskId: task.id,
    actorId: req.user.id,
    roleAtTime: req.user.role,
    action: 'commented',
    summary: `Comment added by ${req.user.role}`,
  })
  return res.status(201).json(comment)
}

export async function listTaskActivity(req, res) {
  const task = await prisma.task.findUnique({ where: { id: req.params.id } })
  if (!task) return res.status(404).json({ error: 'Task not found' })
  if (!canAccessTask(task, req.user)) return res.status(403).json({ error: 'Insufficient permissions' })

  const activities = await prisma.taskActivity.findMany({
    where: { taskId: task.id },
    orderBy: { createdAt: 'desc' },
    include: {
      actor: { select: { id: true, name: true, role: true } },
    },
  })
  return res.json({ activities })
}
