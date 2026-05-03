import { ZodError } from 'zod'
import { logError } from '../lib/logger.js'

/**
 * Central error handler — keeps API responses predictable for the SPA.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const issues = err.errors.map((i) => ({ path: i.path.join('.'), message: i.message }))
    return res.status(400).json({ error: 'Validation failed', details: issues })
  }

  if (typeof err.status === 'number' && err.message) {
    return res.status(err.status).json({ error: err.message })
  }

  logError('Unhandled error', err, { path: req.path })
  return res.status(500).json({ error: 'Internal server error' })
}
