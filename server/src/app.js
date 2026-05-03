import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import authRoutes from './routes/auth.routes.js'
import taskRoutes from './routes/task.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import kedenRoutes from './routes/keden.routes.js'
import testRoutes from './routes/test.routes.js'
import notificationRoutes from './routes/notification.routes.js'
import { errorHandler } from './middleware/error.middleware.js'
import { logInfo } from './lib/logger.js'

/**
 * Express application composition — routers are grouped by REST resource for clarity.
 * API version prefix (/api/v1) can be inserted here when backwards compatibility matters.
 */

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    }),
  )
  app.use(express.json())

  app.use(morgan('combined'))

  app.get('/health', (_req, res) => res.json({ status: 'ok' }))

  app.use('/api/auth', authRoutes)
  app.use('/api/tasks', taskRoutes)
  app.use('/api/dashboard', dashboardRoutes)
  app.use('/api/keden', kedenRoutes)
  app.use('/api/notifications', notificationRoutes)
  // Spec alias: exposes mock HR feed at /keden/employees (matches integration doc wording)
  app.use('/keden', kedenRoutes)
  app.use('/api/test', testRoutes)

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }))
  app.use(errorHandler)

  return app
}

export function announceRoutes(port) {
  logInfo(`API listening on http://localhost:${port}`, {
    auth: '/api/auth',
    tasks: '/api/tasks',
    dashboard: '/api/dashboard/stats',
    kedenEmployees: '/api/keden/employees',
    testPing: '/api/test/ping',
  })
}
