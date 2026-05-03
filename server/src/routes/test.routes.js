import { Router } from 'express'

/**
 * Example API test helpers — wired for manual smoke checks or scripted HTTP asserts in CI.
 * Improvement: migrate to Vitest/Jest hitting supertest instead of exposing in production builds.
 */
const r = Router()

r.get('/ping', (_req, res) => res.json({ ok: true, service: 'codecraft-keden-api' }))

r.get('/echo-headers', (req, res) => res.json({ headers: req.headers }))

r.post('/validate-json', (req, res) => {
  const body = req.body
  const valid = typeof body === 'object' && body !== null && !Array.isArray(body)
  res.status(valid ? 200 : 400).json({ ok: valid, receivedKeys: valid ? Object.keys(body) : [] })
})

export default r
