import { prisma } from '../lib/db.js'
import { addNotificationClient, removeNotificationClient } from '../lib/notificationBus.js'

export async function listMyNotifications(req, res) {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })
  const unreadCount = await prisma.notification.count({
    where: { userId: req.user.id, isRead: false },
  })
  return res.json({ notifications, unreadCount })
}

export function streamNotifications(req, res) {
  res.writeHead(200, {
    Connection: 'keep-alive',
    'Cache-Control': 'no-cache',
    'Content-Type': 'text/event-stream',
    'X-Accel-Buffering': 'no',
  })
  res.write('retry: 10000\n\n')
  addNotificationClient(req.user.id, res)
  req.on('close', () => removeNotificationClient(req.user.id, res))
}

export async function markAllAsRead(req, res) {
  await prisma.notification.updateMany({
    where: { userId: req.user.id, isRead: false },
    data: { isRead: true },
  })
  return res.json({ ok: true })
}
