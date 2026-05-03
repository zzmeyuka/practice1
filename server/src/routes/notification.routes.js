import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import * as notifications from '../controllers/notification.controller.js'

const r = Router()

r.use(requireAuth)
r.get('/', notifications.listMyNotifications)
r.get('/stream', notifications.streamNotifications)
r.post('/read-all', notifications.markAllAsRead)

export default r
