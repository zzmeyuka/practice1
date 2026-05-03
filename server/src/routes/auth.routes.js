import { Router } from 'express'
import * as auth from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const r = Router()

r.post('/register', auth.register)
r.post('/login', auth.login)
r.get('/me', requireAuth, auth.me)

export default r
