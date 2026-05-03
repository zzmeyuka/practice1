import { verifyToken } from '../lib/token.js'
import * as validators from '../lib/validators.js'

/**
 * Attaches req.user when Authorization: Bearer <JWT> is valid.
 * Extend with refresh tokens / role caching if mobile clients are added later.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization
  const raw = validators.extractBearer(header)
  const token = raw.ok ? raw.token : req.query?.token
  if (!token) {
    return res.status(401).json({ error: raw.error || 'Missing authentication token' })
  }
  try {
    const decoded = verifyToken(token)
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    }
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

/**
 * Middleware factory: restricts route to listed roles after requireAuth has run.
 */
export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' })
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }
    next()
  }
}
