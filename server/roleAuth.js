import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { HttpError } from './httpError.js'
import { connectMongoose } from './mongooseDatabase.js'
import ProviderProfile from './models/ProviderProfile.js'
import User from './models/User.js'

const cookieName = 'little_steps_session'
const dummyHash = '$2b$12$4r6fY1iUhHnlrgxwff/t5ue9c4bsHCSXgZ3u2K7V/Gp9u9VaIYaze'
const attempts = new Map()
const lifetimeHours = Math.max(1, Math.min(24, Number(process.env.APP_SESSION_HOURS) || 8))

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new HttpError(503, 'Authentication is not configured. Set a random JWT_SECRET of at least 32 characters.')
  }
  return secret
}

function getToken(req) {
  const header = req.get('authorization')
  if (header?.startsWith('Bearer ')) return header.slice(7).trim()
  const cookie = req.headers.cookie
  const pair = cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))
  const value = pair?.slice(cookieName.length + 1) || ''
  return /^[A-Za-z0-9._-]{20,4096}$/.test(value) ? value : ''
}

export function setAuthCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${lifetimeHours * 60 * 60}${secure}`)
}

export function clearAuthCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${cookieName}=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0${secure}`)
}

export function requireSameOrigin(req, res, next) {
  const origin = req.get('origin')
  if (!origin) return next(new HttpError(403, 'A same-origin request is required.'))
  let actualOrigin
  try {
    actualOrigin = new URL(origin).origin
  } catch {
    return next(new HttpError(403, 'A same-origin request is required.'))
  }
  const configuredOrigin = process.env.APP_ORIGIN?.trim()
  if (configuredOrigin) {
    try {
      if (new URL(configuredOrigin).origin !== actualOrigin) return next(new HttpError(403, 'A same-origin request is required.'))
    } catch {
      return next(new HttpError(503, 'Admin origin configuration is invalid.'))
    }
  } else if (new URL(origin).host !== req.get('host')) {
    return next(new HttpError(403, 'A same-origin request is required.'))
  }
  if (process.env.NODE_ENV === 'production' && !actualOrigin.startsWith('https://')) {
    return next(new HttpError(403, 'Account requests must use HTTPS.'))
  }
  next()
}

export function recordLoginAttempt(ip, success = false) {
  const now = Date.now()
  for (const [key, record] of attempts) {
    if (now - record.startedAt > 15 * 60 * 1000) attempts.delete(key)
  }
  if (success) {
    attempts.delete(ip)
    return
  }
  const current = attempts.get(ip)
  if (!current) {
    if (attempts.size >= 10000) return
    attempts.set(ip, { count: 1, startedAt: now })
    return
  }
  current.count += 1
}

export function loginIsLimited(ip) {
  const attempt = attempts.get(ip)
  if (!attempt) return attempts.size >= 10000
  return Date.now() - attempt.startedAt <= 15 * 60 * 1000 && attempt.count >= 8
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash)
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12)
}

export function createAuthToken(user) {
  return jwt.sign({ role: user.role }, getJwtSecret(), {
    subject: String(user._id),
    issuer: 'little-steps',
    audience: 'little-steps-web',
    expiresIn: `${lifetimeHours}h`,
  })
}

export function createPasswordResetToken() {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 60 * 60 * 1000) }
}

export function hashPasswordResetToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export async function authenticateUser(req, res, next) {
  try {
    const token = getToken(req)
    if (!token) throw new HttpError(401, 'Sign in is required.')
    let payload
    try {
      payload = jwt.verify(token, getJwtSecret(), { issuer: 'little-steps', audience: 'little-steps-web' })
    } catch {
      clearAuthCookie(res)
      throw new HttpError(401, 'Your session expired. Please sign in again.')
    }
    if (!['parent', 'provider'].includes(payload.role)) throw new HttpError(403, 'This account does not have a supported role.')
    await connectMongoose()
    const user = await User.findOne({ _id: payload.sub, role: payload.role, disabled: false }).lean()
    if (!user) {
      clearAuthCookie(res)
      throw new HttpError(401, 'This account is unavailable. Please sign in again.')
    }
    req.user = { id: String(user._id), name: user.name, email: user.email, phone: user.phone, address: user.address || '', role: user.role }
    if (user.role === 'provider') {
      const profile = await ProviderProfile.findOne({ userId: user._id }).select('status feedback centerName').lean()
      req.user.provider = profile ? { status: profile.status, feedback: profile.feedback, centerName: profile.centerName } : null
    }
    next()
  } catch (error) {
    next(error)
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new HttpError(401, 'Sign in is required.'))
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'This account cannot access that resource.'))
    next()
  }
}

export function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

export function publicUser(user, provider = null) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address || '',
    role: user.role,
    ...(provider ? { provider } : {}),
  }
}

export function dummyPasswordCheck(password) {
  return verifyPassword(password, dummyHash)
}
