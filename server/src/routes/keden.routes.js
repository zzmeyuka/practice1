import { Router } from 'express'
import { requireAuth } from '../middleware/auth.middleware.js'
import * as mockKeden from '../services/mockKeden.service.js'

/**
 * Fake Keden integration namespace — prefixed at app level with /api/keden
 */
const r = Router()

r.use(requireAuth)

r.get('/employees', async (_req, res, next) => {
  try {
    const employees = await mockKeden.fetchKedenEmployeeDirectorySnapshot()
    return res.json({ source: 'mock-keden-hr', employees })
  } catch (e) {
    next(e)
  }
})

export default r
