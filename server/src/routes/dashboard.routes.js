import { Router } from 'express'
import * as dash from '../controllers/dashboard.controller.js'
import { requireAuth, requireRoles } from '../middleware/auth.middleware.js'

const r = Router()

r.use(requireAuth)
r.get('/stats', dash.getDashboardStats)
r.get('/manager-analytics', requireRoles('manager'), dash.getManagerAnalytics)

export default r
