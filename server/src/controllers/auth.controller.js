import bcrypt from 'bcryptjs'
import { prisma } from '../lib/db.js'
import { signToken } from '../lib/token.js'
import { loginSchema, registerSchema } from '../lib/validators.js'
import { logInfo } from '../lib/logger.js'

/**
 * Auth controller — JWT payload holds sub (user id), email, role.
 * Improvement: refresh tokens + httpOnly cookies for XSS hardening on web clients.
 */

function userPublic(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    createdAt: u.createdAt,
  }
}

export async function register(req, res, next) {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return next(parsed.error)

  const { name, email, password, department } = parsed.data
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } })
  if (existing) {
    const err = new Error('Email already registered')
    err.status = 409
    return next(err)
  }

  // New accounts are employees by default — managers/admins are promoted via DB or internal HR sync.
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase().trim(),
      passwordHash,
      department,
      role: 'employee',
    },
  })

  logInfo('User registered', { userId: user.id, email: user.email })
  const token = signToken({ sub: user.id, email: user.email, role: user.role })
  return res.status(201).json({ token, user: userPublic(user) })
}

export async function login(req, res, next) {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return next(parsed.error)

  const email = parsed.data.email.toLowerCase().trim()
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    const err = new Error('Invalid email or password')
    err.status = 401
    return next(err)
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash)
  if (!ok) {
    const err = new Error('Invalid email or password')
    err.status = 401
    return next(err)
  }

  logInfo('User logged in', { userId: user.id })
  const token = signToken({ sub: user.id, email: user.email, role: user.role })
  return res.json({ token, user: userPublic(user) })
}

export async function me(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, role: true, department: true, createdAt: true },
  })
  if (!user) return res.status(404).json({ error: 'User not found' })
  return res.json(user)
}
