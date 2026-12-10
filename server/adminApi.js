import express from 'express'
import mongoose from 'mongoose'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { getDatabase } from './database.js'
import { hashSessionToken, verifyAdminPassword } from './security.js'
import { HttpError } from './httpError.js'
import { connectMongoose } from './mongooseDatabase.js'
import Booking from './models/Booking.js'
import CapacitySlot from './models/CapacitySlot.js'
import Caregiver from './models/Caregiver.js'
import Complaint from './models/Complaint.js'
import Cctv from './models/Cctv.js'
import Center from './models/Center.js'
import ChildTimeSlot from './models/ChildTimeSlot.js'
import ProviderProfile from './models/ProviderProfile.js'
import Review from './models/Review.js'
import SafetyPolicy from './models/SafetyPolicy.js'
import User from './models/User.js'
import { LIVE_STREAMING_NOTICE, PRIVACY_NOTICE, toAdminCctv } from './cctvHelpers.js'

const api = express()
const router = express.Router()
const cookieName = 'little_steps_admin'
const dummySalt = '00112233445566778899aabbccddeeff'
const loginAttempts = new Map()
const sessionHours = Math.max(1, Math.min(24, Number(process.env.ADMIN_SESSION_HOURS) || 8))
const sessionLifetime = sessionHours * 60 * 60 * 1000

api.disable('x-powered-by')
api.use(express.json({ limit: '100kb' }))
api.use('/admin', router)

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

function getSessionToken(req) {
  const cookie = req.headers.cookie
  if (!cookie) return ''
  const pair = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))
  const token = pair ? pair.slice(cookieName.length + 1) : ''
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : ''
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${Math.floor(sessionLifetime / 1000)}${secure}`)
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${cookieName}=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0${secure}`)
}

function requireSameOrigin(req, res, next) {
  const origin = req.get('origin')
  if (!origin) return next(new HttpError(403, 'A same-origin request is required.'))
  let parsedOrigin
  try {
    parsedOrigin = new URL(origin)
  } catch {
    return next(new HttpError(403, 'A same-origin request is required.'))
  }
  const configuredOrigin = process.env.APP_ORIGIN?.trim()
  let expectedOrigin = ''
  if (configuredOrigin) {
    try {
      expectedOrigin = new URL(configuredOrigin).origin
    } catch {
      return next(new HttpError(503, 'Admin origin configuration is invalid.'))
    }
  }
  if (expectedOrigin ? parsedOrigin.origin !== expectedOrigin : parsedOrigin.host !== req.get('host')) {
    return next(new HttpError(403, 'A same-origin request is required.'))
  }
  if (process.env.NODE_ENV === 'production' && parsedOrigin.protocol !== 'https:') {
    return next(new HttpError(403, 'Admin requests must use HTTPS.'))
  }
  next()
}

async function authenticateAdmin(req, res, next) {
  try {
    const token = getSessionToken(req)
    if (!token) throw new HttpError(401, 'Admin sign-in is required.')
    const database = await getDatabase()
    const sessions = database.collection('admin_sessions')
    const session = await sessions.findOne({ tokenHash: hashSessionToken(token), expiresAt: { $gt: new Date() } })
    if (!session) {
      clearSessionCookie(res)
      throw new HttpError(401, 'Admin session has expired. Sign in again.')
    }
    const admin = await database.collection('admin_users').findOne({
      _id: session.adminId,
      role: 'admin',
      disabled: { $ne: true },
    })
    if (!admin) {
      await sessions.deleteOne({ _id: session._id })
      clearSessionCookie(res)
      throw new HttpError(403, 'This account is not authorized for admin access.')
    }
    req.admin = { id: String(admin._id), email: admin.email, role: admin.role }
    req.adminSession = session
    next()
  } catch (error) {
    next(error)
  }
}

function inputString(value, field, maxLength = 500) {
  if (typeof value !== 'string') throw new HttpError(400, `${field} is required.`)
  const result = value.trim()
  if (!result || result.length > maxLength) throw new HttpError(400, `${field} must be between 1 and ${maxLength} characters.`)
  return result
}

function appendAudit(state, admin, action, summary) {
  state.audit.unshift({
    id: randomUUID(),
    date: new Date().toISOString(),
    actor: admin.email,
    action,
    summary,
    demo: true,
  })
  state.audit = state.audit.slice(0, 100)
}

async function readDemoState() {
  const database = await getDatabase()
  const state = await database.collection('admin_demo_state').findOne({ _id: 'current' })
  if (!state) throw new HttpError(503, 'Demo records are not initialized. Run npm run admin:seed-demo.')
  return state
}

async function updateDemoState(update) {
  const database = await getDatabase()
  const collection = database.collection('admin_demo_state')
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const current = await collection.findOne({ _id: 'current' })
    if (!current) throw new HttpError(503, 'Demo records are not initialized. Run npm run admin:seed-demo.')
    const next = structuredClone(current)
    const changed = update(next)
    if (!changed) return false
    const expectedRevision = Number(current.revision) || 0
    next.revision = expectedRevision + 1
    const { _id, ...fields } = next
    const result = await collection.updateOne(
      { _id, revision: expectedRevision },
      { $set: fields },
    )
    if (result.matchedCount === 1) return true
  }
  throw new HttpError(409, 'The sample records changed during this action. Reload and retry.')
}

function findItem(items, id) {
  return items.find((item) => item.id === id)
}

function loginLimit(ip) {
  const now = Date.now()
  for (const [candidate, record] of loginAttempts) {
    if (now - record.startedAt > 15 * 60 * 1000) loginAttempts.delete(candidate)
  }
  const record = loginAttempts.get(ip)
  if (!record || now - record.startedAt > 15 * 60 * 1000) {
    if (!record && loginAttempts.size >= 10000) return true
    loginAttempts.set(ip, { count: 0, startedAt: now })
    return false
  }
  return record.count >= 5
}

function recordFailedLogin(ip) {
  const now = Date.now()
  const record = loginAttempts.get(ip)
  if (!record || now - record.startedAt > 15 * 60 * 1000) {
    loginAttempts.set(ip, { count: 1, startedAt: now })
    return
  }
  record.count += 1
}

router.get('/health', (req, res) => {
  res.json({ service: 'admin-api', configured: Boolean(process.env.MONGODB_URI?.trim()) })
})

router.post('/auth/login', requireSameOrigin, asyncRoute(async (req, res) => {
  const ip = req.ip || 'unknown'
  if (loginLimit(ip)) throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.')
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!email || email.length > 254 || !password || password.length > 128) {
    recordFailedLogin(ip)
    throw new HttpError(401, 'Email or password is incorrect.')
  }

  const database = await getDatabase()
  const admin = await database.collection('admin_users').findOne({ email, role: 'admin', disabled: { $ne: true } })
  const validPassword = admin
    ? await verifyAdminPassword(password, admin.passwordSalt, admin.passwordHash)
    : await verifyAdminPassword(password, dummySalt, '0'.repeat(128))
  if (!admin || !validPassword) {
    recordFailedLogin(ip)
    throw new HttpError(401, 'Email or password is incorrect.')
  }

  loginAttempts.delete(ip)
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + sessionLifetime)
  await database.collection('admin_sessions').insertOne({
    tokenHash: hashSessionToken(token),
    adminId: admin._id,
    role: 'admin',
    expiresAt,
    createdAt: new Date(),
  })
  setSessionCookie(res, token)
  res.json({ admin: { email: admin.email, role: admin.role }, expiresAt })
}))

router.get('/auth/me', authenticateAdmin, (req, res) => {
  res.json({ admin: req.admin })
})

router.post('/auth/logout', requireSameOrigin, authenticateAdmin, asyncRoute(async (req, res) => {
  const database = await getDatabase()
  await database.collection('admin_sessions').deleteOne({ _id: req.adminSession._id })
  clearSessionCookie(res)
  res.status(204).end()
}))

router.use(authenticateAdmin)
router.use((req, res, next) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) return requireSameOrigin(req, res, next)
  next()
})

router.get('/bootstrap', asyncRoute(async (req, res) => {
  const state = await readDemoState()
  const { _id, ...data } = state
  res.json({ data, demo: true })
}))

router.get('/documents/:id', asyncRoute(async (req, res) => {
  const state = await readDemoState()
  const document = findItem(state.documents, req.params.id)
  if (!document) throw new HttpError(404, 'Document record not found.')
  res.json({
    document: {
      ...document,
      accessNote: document.fileAvailable ? 'Protected document metadata.' : 'This sample record has no stored document file.',
    },
    demo: true,
  })
}))

router.patch('/parents/:id/status', asyncRoute(async (req, res) => {
  const status = req.body?.status
  if (!['active', 'suspended'].includes(status)) throw new HttpError(400, 'Parent status must be active or suspended.')
  const changed = await updateDemoState((state) => {
    const parent = findItem(state.parents, req.params.id)
    if (!parent) return false
    parent.status = status
    appendAudit(state, req.admin, 'parent-status', `${parent.name} sample account set to ${status}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Parent record not found.')
  res.json({ success: true, demo: true })
}))

router.patch('/providers/:id/decision', asyncRoute(async (req, res) => {
  const decision = req.body?.decision
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Choose approve or reject.')
  const feedback = typeof req.body.feedback === 'string' ? req.body.feedback.trim() : ''
  if (decision === 'rejected' && feedback.length < 5) throw new HttpError(400, 'Add a short reason before rejecting an application.')
  const changed = await updateDemoState((state) => {
    const provider = findItem(state.providers, req.params.id)
    if (!provider) return false
    provider.status = decision
    provider.feedback = feedback
    provider.reviewedAt = new Date().toISOString()
    state.documents.filter((item) => item.ownerType === 'Provider' && item.entityId === provider.id).forEach((item) => { item.status = decision })
    appendAudit(state, req.admin, `provider-${decision}`, `${provider.centerName} sample application ${decision}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Provider application not found.')
  res.json({ success: true, demo: true })
}))

router.patch('/centers/:id/verification', asyncRoute(async (req, res) => {
  const { decision, feedback, checklist } = req.body || {}
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Choose approve or reject.')
  const reviewNote = typeof feedback === 'string' ? feedback.trim() : ''
  if (decision === 'rejected' && reviewNote.length < 5) throw new HttpError(400, 'Add a short reason before rejecting centre verification.')
  const changed = await updateDemoState((state) => {
    const center = findItem(state.centers, req.params.id)
    if (!center) return false
    if (!checklist || center.safetyChecklist.some((item) => typeof checklist[item.id] !== 'boolean')) {
      throw new HttpError(400, 'Review each safety checklist item before recording a decision.')
    }
    center.safetyChecklist = center.safetyChecklist.map((item) => ({ ...item, checked: checklist[item.id] }))
    if (decision === 'approved' && center.safetyChecklist.some((item) => !item.checked)) {
      throw new HttpError(400, 'All safety checklist items must be reviewed before approval.')
    }
    center.status = decision
    center.feedback = reviewNote
    center.reviewedAt = new Date().toISOString()
    state.documents.filter((item) => item.ownerType === 'Center' && item.entityId === center.id).forEach((item) => { item.status = decision })
    appendAudit(state, req.admin, `center-${decision}`, `${center.name} sample centre ${decision}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Centre record not found.')
  res.json({ success: true, demo: true })
}))

router.patch('/caregivers/:id/verification', asyncRoute(async (req, res) => {
  const { decision, identityVerified, qualificationVerified, backgroundCheck } = req.body || {}
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Choose approve or reject.')
  const changed = await updateDemoState((state) => {
    const caregiver = findItem(state.caregivers, req.params.id)
    if (!caregiver) return false
    if (typeof identityVerified !== 'boolean' || typeof qualificationVerified !== 'boolean' || !['clear', 'review', 'pending'].includes(backgroundCheck)) {
      throw new HttpError(400, 'Review identity, qualifications, and background status.')
    }
    if (decision === 'approved' && (!identityVerified || !qualificationVerified || backgroundCheck !== 'clear')) {
      throw new HttpError(400, 'Verify identity and qualifications and confirm a clear background check before approval.')
    }
    caregiver.identityVerified = identityVerified
    caregiver.qualificationVerified = qualificationVerified
    caregiver.backgroundCheck = backgroundCheck
    caregiver.status = decision
    caregiver.reviewedAt = new Date().toISOString()
    state.documents.filter((item) => item.ownerType === 'Caregiver' && item.entityId === caregiver.id).forEach((item) => { item.status = decision })
    appendAudit(state, req.admin, `caregiver-${decision}`, `${caregiver.name} sample caregiver ${decision}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Caregiver record not found.')
  res.json({ success: true, demo: true })
}))

router.patch('/bookings/:id/status', asyncRoute(async (req, res) => {
  const status = req.body?.status
  if (!['pending', 'confirmed', 'rejected', 'cancelled', 'completed'].includes(status)) {
    throw new HttpError(400, 'Choose a supported booking status.')
  }
  const changed = await updateDemoState((state) => {
    const booking = findItem(state.bookings, req.params.id)
    if (!booking) return false
    booking.status = status
    booking.updatedAt = new Date().toISOString()
    appendAudit(state, req.admin, 'booking-status', `${booking.id} sample booking set to ${status}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Booking record not found.')
  res.json({ success: true, demo: true })
}))

router.patch('/disputes/:id', asyncRoute(async (req, res) => {
  const { status, resolution } = req.body || {}
  if (!['open', 'investigating', 'resolved', 'dismissed'].includes(status)) throw new HttpError(400, 'Choose a supported complaint status.')
  const note = typeof resolution === 'string' ? resolution.trim() : ''
  if (status === 'resolved' && note.length < 5) throw new HttpError(400, 'Record a resolution before closing a complaint.')
  const changed = await updateDemoState((state) => {
    const dispute = findItem(state.disputes, req.params.id)
    if (!dispute) return false
    dispute.status = status
    dispute.resolution = note
    dispute.updatedAt = new Date().toISOString()
    appendAudit(state, req.admin, 'dispute-status', `${dispute.id} sample complaint set to ${status}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Complaint record not found.')
  res.json({ success: true, demo: true })
}))

function categoryFields(body, current = {}) {
  return {
    name: inputString(body?.name ?? current.name, 'Category name', 70),
    description: inputString(body?.description ?? current.description, 'Category description', 240),
    active: typeof body?.active === 'boolean' ? body.active : current.active ?? true,
  }
}

router.post('/categories', asyncRoute(async (req, res) => {
  const fields = categoryFields(req.body)
  const item = { id: `category-${randomUUID()}`, ...fields, demo: true }
  const changed = await updateDemoState((state) => {
    if (state.categories.some((category) => category.name.toLowerCase() === fields.name.toLowerCase())) {
      throw new HttpError(409, 'A category with this name already exists.')
    }
    state.categories.push(item)
    appendAudit(state, req.admin, 'category-created', `Added sample category ${item.name}.`)
    return true
  })
  if (!changed) throw new HttpError(409, 'Category was not added.')
  res.status(201).json({ item, demo: true })
}))

router.patch('/categories/:id', asyncRoute(async (req, res) => {
  const changed = await updateDemoState((state) => {
    const item = findItem(state.categories, req.params.id)
    if (!item) return false
    const fields = categoryFields(req.body, item)
    if (state.categories.some((category) => category.id !== item.id && category.name.toLowerCase() === fields.name.toLowerCase())) {
      throw new HttpError(409, 'A category with this name already exists.')
    }
    Object.assign(item, fields)
    appendAudit(state, req.admin, 'category-updated', `Updated sample category ${item.name}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Category not found.')
  res.json({ success: true, demo: true })
}))

router.delete('/categories/:id', asyncRoute(async (req, res) => {
  const changed = await updateDemoState((state) => {
    const index = state.categories.findIndex((item) => item.id === req.params.id)
    if (index < 0) return false
    const [item] = state.categories.splice(index, 1)
    appendAudit(state, req.admin, 'category-deleted', `Deleted sample category ${item.name}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Category not found.')
  res.status(204).end()
}))

function ageGroupFields(body, current = {}) {
  return {
    name: inputString(body?.name ?? current.name, 'Age group name', 50),
    range: inputString(body?.range ?? current.range, 'Age range', 60),
    description: inputString(body?.description ?? current.description, 'Age group description', 240),
    active: typeof body?.active === 'boolean' ? body.active : current.active ?? true,
  }
}

router.post('/age-groups', asyncRoute(async (req, res) => {
  const fields = ageGroupFields(req.body)
  const item = { id: `age-${randomUUID()}`, ...fields, demo: true }
  await updateDemoState((state) => {
    if (state.ageGroups.some((group) => group.name.toLowerCase() === fields.name.toLowerCase())) {
      throw new HttpError(409, 'An age group with this name already exists.')
    }
    state.ageGroups.push(item)
    appendAudit(state, req.admin, 'age-group-created', `Added sample age group ${item.name}.`)
    return true
  })
  res.status(201).json({ item, demo: true })
}))

router.patch('/age-groups/:id', asyncRoute(async (req, res) => {
  const changed = await updateDemoState((state) => {
    const item = findItem(state.ageGroups, req.params.id)
    if (!item) return false
    const fields = ageGroupFields(req.body, item)
    if (state.ageGroups.some((group) => group.id !== item.id && group.name.toLowerCase() === fields.name.toLowerCase())) {
      throw new HttpError(409, 'An age group with this name already exists.')
    }
    Object.assign(item, fields)
    appendAudit(state, req.admin, 'age-group-updated', `Updated sample age group ${item.name}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Age group not found.')
  res.json({ success: true, demo: true })
}))

router.delete('/age-groups/:id', asyncRoute(async (req, res) => {
  const changed = await updateDemoState((state) => {
    const index = state.ageGroups.findIndex((item) => item.id === req.params.id)
    if (index < 0) return false
    const [item] = state.ageGroups.splice(index, 1)
    appendAudit(state, req.admin, 'age-group-deleted', `Deleted sample age group ${item.name}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Age group not found.')
  res.status(204).end()
}))

router.patch('/content/:kind/:id', asyncRoute(async (req, res) => {
  const collectionName = req.params.kind === 'policies' ? 'policies'
    : req.params.kind === 'pages' ? 'pages'
      : ''
  if (!collectionName) throw new HttpError(404, 'Content section not found.')
  const changed = await updateDemoState((state) => {
    const item = findItem(state.content[collectionName], req.params.id)
    if (!item) return false
    item.title = inputString(req.body?.title ?? item.title, 'Title', 100)
    item.body = inputString(req.body?.body ?? item.body, 'Content', 3000)
    if (typeof req.body?.published === 'boolean') item.published = req.body.published
    item.updatedAt = new Date().toISOString()
    appendAudit(state, req.admin, 'content-updated', `Updated sample ${req.params.kind}: ${item.title}.`)
    return true
  })
  if (!changed) throw new HttpError(404, 'Content record not found.')
  res.json({ success: true, demo: true })
}))

router.get('/reports', asyncRoute(async (req, res) => {
  await connectMongoose()
  const { from = '', to = '', city = '', providerId = '', status = '' } = req.query
  const validDate = (value) => {
    if (!value) return true
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const [year, month, day] = value.split('-').map(Number)
    const parsed = new Date(Date.UTC(year, month - 1, day))
    return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
  }
  if (!validDate(from) || !validDate(to)) throw new HttpError(400, 'Use valid YYYY-MM-DD report dates.')
  if (from && to && from > to) throw new HttpError(400, 'Report start date must be on or before the end date.')
  if (status && !['pending', 'confirmed', 'rejected', 'cancelled', 'completed'].includes(status)) {
    throw new HttpError(400, 'Choose a supported booking status.')
  }
  const filter = {}
  if (from || to) {
    filter.startDate = {}
    if (from) filter.startDate.$gte = from
    if (to) filter.startDate.$lte = to
  }
  if (city) {
    const centers = await Center.find({ city: String(city) }).select('_id').lean()
    filter.centerId = { $in: centers.map((center) => center._id) }
  }
  if (providerId) filter.providerId = recordId(providerId, 'Provider ID')
  if (status) filter.status = status
  const bookings = await Booking.find(filter)
    .populate('parentId', 'name')
    .populate('centerId', 'name city providerId')
    .populate('providerId', 'name')
    .sort({ startDate: -1 })
    .limit(1000)
    .lean()
  const rows = bookings.map((booking) => ({
    id: String(booking._id),
    parent: booking.parentId?.name || 'Unavailable',
    provider: booking.providerId?.name || 'Unavailable',
    center: booking.centerId?.name || 'Unavailable',
    city: booking.centerId?.city || '',
    careDate: booking.startDate,
    status: booking.status,
    amount: booking.amount,
  }))
  const byStatus = {}
  const estimatedAmount = rows.reduce((total, booking) => {
    byStatus[booking.status] = (byStatus[booking.status] || 0) + 1
    return total + booking.amount
  }, 0)
  res.json({ report: { filters: { from, to, city, providerId, status }, count: rows.length, estimatedAmount, byStatus, bookings: rows }, demo: false })
}))

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function recordId(value, field) {
  if (!mongoose.isValidObjectId(value)) throw new HttpError(400, `${field} is invalid.`)
  return value
}

function documentSummary(document) {
  return {
    id: document.id,
    kind: document.kind,
    originalName: document.originalName,
    mimeType: document.mimeType,
    size: document.size,
    uploadedAt: document.uploadedAt,
  }
}

router.get('/records/overview', asyncRoute(async (req, res) => {
  await connectMongoose()
  const [parents, providers, centers, pendingProviders, pendingCenters, bookings] = await Promise.all([
    User.countDocuments({ role: 'parent' }),
    User.countDocuments({ role: 'provider' }),
    Center.countDocuments(),
    ProviderProfile.countDocuments({ status: 'pending' }),
    Center.countDocuments({ status: 'pending' }),
    Booking.countDocuments(),
  ])
  res.json({ data: { parents, providers, centers, pendingProviders, pendingCenters, bookings }, demo: false })
}))

router.get('/records/users', asyncRoute(async (req, res) => {
  await connectMongoose()
  const role = req.query.role
  if (role !== undefined && !['parent', 'provider'].includes(role)) throw new HttpError(400, 'Choose a parent or provider account type.')
  const status = req.query.status
  if (status !== undefined && !['active', 'disabled'].includes(status)) throw new HttpError(400, 'Choose active or disabled account status.')
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : ''
  const filter = {}
  if (role) filter.role = role
  if (status) filter.disabled = status === 'disabled'
  if (search) filter.$or = [
    { name: new RegExp(escapeRegex(search), 'i') },
    { email: new RegExp(escapeRegex(search), 'i') },
  ]
  const users = await User.find(filter).select('name email phone role disabled createdAt').sort({ createdAt: -1 }).limit(200).lean()
  res.json({ users: users.map((user) => ({ id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role, status: user.disabled ? 'disabled' : 'active', createdAt: user.createdAt })), demo: false })
}))

router.patch('/records/users/:id/status', asyncRoute(async (req, res) => {
  await connectMongoose()
  const id = recordId(req.params.id, 'User ID')
  const status = req.body?.status
  if (!['active', 'disabled'].includes(status)) throw new HttpError(400, 'Choose active or disabled account status.')
  const user = await User.findByIdAndUpdate(id, { $set: { disabled: status === 'disabled' } }, { returnDocument: 'after', runValidators: true }).select('name role disabled')
  if (!user) throw new HttpError(404, 'User account not found.')
  res.json({ user: { id: String(user._id), name: user.name, role: user.role, status: user.disabled ? 'disabled' : 'active' }, demo: false })
}))

router.get('/records/providers', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.query.status
  if (status !== undefined && !['pending', 'approved', 'rejected'].includes(status)) throw new HttpError(400, 'Choose a supported verification status.')
  const filter = status ? { status } : {}
  const profiles = await ProviderProfile.find(filter).populate('userId', 'name email phone disabled').sort({ createdAt: -1 }).limit(200).lean()
  res.json({ providers: profiles.filter((profile) => profile.userId).map((profile) => ({
    id: String(profile._id),
    userId: String(profile.userId._id),
    name: profile.userId.name,
    email: profile.userId.email,
    phone: profile.userId.phone,
    accountDisabled: profile.userId.disabled,
    centerName: profile.centerName,
    status: profile.status,
    feedback: profile.feedback,
    documents: profile.documents.map(documentSummary),
    createdAt: profile.createdAt,
  })), demo: false })
}))

router.patch('/records/providers/:id/decision', asyncRoute(async (req, res) => {
  await connectMongoose()
  const id = recordId(req.params.id, 'Provider ID')
  const decision = req.body?.decision
  const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback.trim() : ''
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Choose approve or reject.')
  if (decision === 'rejected' && feedback.length < 5) throw new HttpError(400, 'Add a short reason before rejecting a provider.')
  const profile = await ProviderProfile.findById(id)
  if (!profile) throw new HttpError(404, 'Provider application not found.')
  if (decision === 'approved') {
    const kinds = new Set(profile.documents.map((document) => document.kind))
    if (!kinds.has('identity') || !kinds.has('business-registration')) {
      throw new HttpError(409, 'Review and store identity and business-registration documents before approving this provider.')
    }
    const user = await User.findOne({ _id: profile.userId, disabled: false })
    if (!user) throw new HttpError(409, 'Disabled provider accounts cannot be approved.')
  }
  profile.status = decision
  profile.feedback = feedback
  await profile.save()
  res.json({ provider: { id: String(profile._id), status: profile.status, feedback: profile.feedback }, demo: false })
}))

router.get('/records/centers', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.query.status
  if (status !== undefined && !['pending', 'approved', 'rejected'].includes(status)) throw new HttpError(400, 'Choose a supported verification status.')
  const filter = status ? { status } : {}
  const centers = await Center.find(filter).populate('providerId', 'name email phone').sort({ createdAt: -1 }).limit(200).lean()
  res.json({ centers: centers.filter((center) => center.providerId).map((center) => ({
    id: String(center._id),
    name: center.name,
    address: center.address,
    city: center.city,
    pinCode: center.pinCode,
    provider: { id: String(center.providerId._id), name: center.providerId.name, email: center.providerId.email, phone: center.providerId.phone },
    serviceTypes: center.serviceTypes,
    ageGroups: center.ageGroups,
    capacity: center.capacity,
    status: center.status,
    feedback: center.feedback,
    verificationChecklist: center.verificationChecklist,
    createdAt: center.createdAt,
  })), demo: false })
}))

router.patch('/records/centers/:id/verification', asyncRoute(async (req, res) => {
  await connectMongoose()
  const id = recordId(req.params.id, 'Center ID')
  const { decision, feedback, checklist } = req.body || {}
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Choose approve or reject.')
  const note = typeof feedback === 'string' ? feedback.trim() : ''
  if (decision === 'rejected' && note.length < 5) throw new HttpError(400, 'Add a short reason before rejecting a center.')
  const checklistKeys = ['premisesInspected', 'emergencyPlanReviewed', 'caregiverChecksReviewed', 'capacityConfirmed']
  if (!checklist || checklistKeys.some((key) => typeof checklist[key] !== 'boolean')) {
    throw new HttpError(400, 'Review every center safety item before recording a decision.')
  }
  if (decision === 'approved' && checklistKeys.some((key) => !checklist[key])) {
    throw new HttpError(400, 'All safety checks must pass before approving a center.')
  }
  const center = await Center.findById(id)
  if (!center) throw new HttpError(404, 'Center verification record not found.')
  if (decision === 'approved') {
    const provider = await ProviderProfile.findOne({ userId: center.providerId, status: 'approved' })
    if (!provider) throw new HttpError(409, 'Approve the provider before approving this center.')
    const account = await User.findOne({ _id: center.providerId, disabled: false })
    if (!account) throw new HttpError(409, 'Disabled provider accounts cannot have approved centers.')
  }
  center.verificationChecklist = Object.fromEntries(checklistKeys.map((key) => [key, checklist[key]]))
  center.status = decision
  center.feedback = note
  await center.save()
  res.json({ center: { id: String(center._id), status: center.status, feedback: center.feedback, verificationChecklist: center.verificationChecklist }, demo: false })
}))

router.get('/records/bookings', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.query.status
  if (status !== undefined && !['pending', 'confirmed', 'rejected', 'cancelled', 'completed'].includes(status)) {
    throw new HttpError(400, 'Choose a supported booking status.')
  }
  const bookings = await Booking.find(status ? { status } : {}).populate('parentId', 'name email').populate('childId', 'name').populate('centerId', 'name city').sort({ createdAt: -1 }).limit(500).lean()
  res.json({ bookings: bookings.map((booking) => ({
    id: String(booking._id),
    parent: booking.parentId ? { id: String(booking.parentId._id), name: booking.parentId.name, email: booking.parentId.email } : null,
    child: booking.childId?.name || 'Unavailable',
    center: booking.centerId?.name || 'Unavailable',
    city: booking.centerId?.city || '',
    providerId: String(booking.providerId),
    plan: booking.plan,
    startDate: booking.startDate,
    endDate: booking.endDate,
    status: booking.status,
    amount: booking.amount,
    createdAt: booking.createdAt,
  })), demo: false })
}))

router.patch('/records/bookings/:id/status', asyncRoute(async (req, res) => {
  await connectMongoose()
  const id = recordId(req.params.id, 'Booking ID')
  const status = req.body?.status
  if (!['cancelled', 'completed'].includes(status)) throw new HttpError(400, 'Admin can mark a booking cancelled or completed.')
  const bookingFilter = { _id: id, status: { $in: ['pending', 'confirmed'] } }
  if (status === 'completed') bookingFilter.endDate = { $lt: new Date().toISOString().slice(0, 10) }
  const booking = await Booking.findOneAndUpdate(
    bookingFilter,
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!booking) throw new HttpError(404, 'Active booking not found.')
  if (status === 'cancelled') {
    await Promise.all([
      CapacitySlot.updateMany({ bookingIds: booking._id }, { $pull: { bookingIds: booking._id } }),
      ChildTimeSlot.deleteMany({ bookingId: booking._id }),
    ])
  }
  res.json({ booking: { id: String(booking._id), status: booking.status }, demo: false })
}))

router.get('/records/caregivers', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.query.status
  if (status !== undefined && !['pending', 'approved', 'rejected'].includes(status)) {
    throw new HttpError(400, 'Choose a supported caregiver status.')
  }
  const caregivers = await Caregiver.find(status ? { status } : {})
    .populate('providerId', 'name')
    .sort({ createdAt: -1 })
    .limit(300)
    .lean()
  res.json({ caregivers: caregivers.map((caregiver) => ({
    id: String(caregiver._id),
    name: caregiver.name,
    role: caregiver.role,
    qualification: caregiver.qualification,
    experience: caregiver.experience,
    centerName: caregiver.providerId?.name || 'Provider',
    status: caregiver.status,
    identityVerified: caregiver.identityVerified,
    qualificationVerified: caregiver.qualificationVerified,
    backgroundCheck: caregiver.backgroundCheck,
  })), demo: false })
}))

router.patch('/records/caregivers/:id/verification', asyncRoute(async (req, res) => {
  await connectMongoose()
  const id = recordId(req.params.id, 'Caregiver ID')
  const { decision, identityVerified, qualificationVerified, backgroundCheck } = req.body || {}
  if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Choose approve or reject.')
  if (typeof identityVerified !== 'boolean' || typeof qualificationVerified !== 'boolean'
    || !['clear', 'review', 'pending'].includes(backgroundCheck)) {
    throw new HttpError(400, 'Review identity, qualifications, and background status.')
  }
  if (decision === 'approved' && (!identityVerified || !qualificationVerified || backgroundCheck !== 'clear')) {
    throw new HttpError(400, 'All caregiver checks must pass before approval.')
  }
  const caregiver = await Caregiver.findByIdAndUpdate(
    id,
    { $set: { status: decision, identityVerified, qualificationVerified, backgroundCheck } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!caregiver) throw new HttpError(404, 'Caregiver record not found.')
  res.json({ caregiver: { id: String(caregiver._id), status: caregiver.status }, demo: false })
}))

router.get('/records/complaints', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.query.status
  if (status !== undefined && !['open', 'investigating', 'resolved', 'dismissed'].includes(status)) {
    throw new HttpError(400, 'Choose a supported complaint status.')
  }
  const complaints = await Complaint.find(status ? { status } : {})
    .populate('parentId', 'name')
    .populate('providerId', 'name')
    .sort({ createdAt: -1 })
    .limit(300)
    .lean()
  res.json({ complaints: complaints.map((item) => ({
    id: String(item._id),
    parent: item.parentId?.name || 'Unavailable',
    provider: item.providerId?.name || 'Unavailable',
    bookingId: item.bookingId ? String(item.bookingId) : '',
    subject: item.subject,
    details: item.details,
    status: item.status,
    resolution: item.resolution,
    createdAt: item.createdAt,
  })), demo: false })
}))

router.patch('/records/complaints/:id', asyncRoute(async (req, res) => {
  await connectMongoose()
  const { status, resolution } = req.body || {}
  if (!['open', 'investigating', 'resolved', 'dismissed'].includes(status)) {
    throw new HttpError(400, 'Choose a supported complaint status.')
  }
  const note = typeof resolution === 'string' ? resolution.trim() : ''
  if (status === 'resolved' && note.length < 5) {
    throw new HttpError(400, 'Record a resolution before closing a complaint.')
  }
  const complaint = await Complaint.findByIdAndUpdate(
    recordId(req.params.id, 'Complaint ID'),
    { $set: { status, resolution: note } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!complaint) throw new HttpError(404, 'Complaint not found.')
  res.json({ complaint: { id: String(complaint._id), status: complaint.status }, demo: false })
}))

router.get('/records/policies', asyncRoute(async (req, res) => {
  await connectMongoose()
  const policies = await SafetyPolicy.find().sort({ updatedAt: -1 }).lean()
  res.json({ policies: policies.map((policy) => ({
    id: String(policy._id),
    title: policy.title,
    body: policy.body,
    published: policy.published,
    updatedAt: policy.updatedAt,
  })), demo: false })
}))

router.post('/records/policies', asyncRoute(async (req, res) => {
  await connectMongoose()
  const policy = await SafetyPolicy.create({
    title: inputString(req.body?.title, 'Policy title', 100),
    body: inputString(req.body?.body, 'Policy content', 3000),
    published: typeof req.body?.published === 'boolean' ? req.body.published : true,
    updatedBy: req.admin.email,
  })
  res.status(201).json({ policy: { id: String(policy._id), title: policy.title, body: policy.body, published: policy.published, updatedAt: policy.updatedAt }, demo: false })
}))

router.patch('/records/policies/:id', asyncRoute(async (req, res) => {
  await connectMongoose()
  const updates = {}
  if (req.body?.title !== undefined) updates.title = inputString(req.body.title, 'Policy title', 100)
  if (req.body?.body !== undefined) updates.body = inputString(req.body.body, 'Policy content', 3000)
  if (req.body?.published !== undefined) {
    if (typeof req.body.published !== 'boolean') throw new HttpError(400, 'Published must be true or false.')
    updates.published = req.body.published
  }
  if (!Object.keys(updates).length) throw new HttpError(400, 'Provide a policy field to update.')
  updates.updatedBy = req.admin.email
  const policy = await SafetyPolicy.findByIdAndUpdate(
    recordId(req.params.id, 'Policy ID'),
    { $set: updates },
    { returnDocument: 'after', runValidators: true },
  )
  if (!policy) throw new HttpError(404, 'Safety policy not found.')
  res.json({ policy: { id: String(policy._id), title: policy.title, body: policy.body, published: policy.published, updatedAt: policy.updatedAt }, demo: false })
}))

router.get('/records/reviews', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.query.status
  if (status !== undefined && !['pending', 'approved', 'rejected'].includes(status)) throw new HttpError(400, 'Choose a supported review status.')
  const reviews = await Review.find(status ? { status } : {}).populate('parentId', 'name email').populate('centerId', 'name').sort({ createdAt: -1 }).limit(200).lean()
  res.json({ reviews: reviews.map((item) => ({ id: String(item._id), parentName: item.parentId?.name || 'Unavailable', parentEmail: item.parentId?.email || '', centerName: item.centerId?.name || 'Unavailable', rating: item.rating, comment: item.comment, status: item.status, createdAt: item.createdAt })), demo: false })
}))

router.patch('/records/reviews/:id/status', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = req.body?.status
  if (!['approved', 'rejected'].includes(status)) throw new HttpError(400, 'Choose approve or reject.')
  const review = await Review.findByIdAndUpdate(recordId(req.params.id, 'Review ID'), { $set: { status, moderatedAt: new Date() } }, { returnDocument: 'after', runValidators: true })
  if (!review) throw new HttpError(404, 'Review not found.')
  res.json({ review: { id: String(review._id), status: review.status }, demo: false })
}))

router.delete('/records/reviews/:id', asyncRoute(async (req, res) => {
  await connectMongoose()
  const review = await Review.findByIdAndDelete(recordId(req.params.id, 'Review ID'))
  if (!review) throw new HttpError(404, 'Review not found.')
  res.status(204).end()
}))

router.get('/records/documents/:providerId/:documentId', asyncRoute(async (req, res) => {
  await connectMongoose()
  const providerId = recordId(req.params.providerId, 'Provider ID')
  const profile = await ProviderProfile.findById(providerId)
  const document = profile?.documents.find((item) => item.id === req.params.documentId)
  if (!document) throw new HttpError(404, 'Provider document not found.')
  const uploadDirectory = resolve(process.cwd(), process.env.PRIVATE_UPLOAD_DIR || 'private_uploads')
  const filePath = resolve(uploadDirectory, document.filename)
  if (filePath === uploadDirectory || !filePath.startsWith(`${uploadDirectory}\\`) && !filePath.startsWith(`${uploadDirectory}/`)) {
    throw new HttpError(400, 'Invalid document path.')
  }
  let content
  try {
    content = await readFile(filePath)
  } catch {
    throw new HttpError(404, 'Stored document file is unavailable.')
  }
  res.setHeader('Content-Type', document.mimeType)
  res.setHeader('Content-Disposition', `attachment; filename="${document.originalName.replace(/["\r\n]/g, '')}"`)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.send(content)
}))

router.get('/cctv', asyncRoute(async (req, res) => {
  await connectMongoose()
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
  if (status && !['pending', 'approved', 'rejected', 'unsubmitted', 'all'].includes(status)) {
    throw new HttpError(400, 'Choose a supported CCTV verification status.')
  }
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase().slice(0, 100) : ''

  const [centers, cctvRecords] = await Promise.all([
    Center.find().populate('providerId', 'name email phone').sort({ createdAt: -1 }).limit(300).lean(),
    Cctv.find().sort({ updatedAt: -1 }).limit(300).lean(),
  ])

  const cctvByCenterId = new Map(cctvRecords.map((item) => [String(item.centerId), item]))
  const allRows = centers.map((center) => toAdminCctv(cctvByCenterId.get(String(center._id)) || null, center, center.providerId))

  const counts = {
    total: allRows.length,
    pending: allRows.filter((item) => item.verificationStatus === 'pending').length,
    approved: allRows.filter((item) => item.verificationStatus === 'approved').length,
    rejected: allRows.filter((item) => item.verificationStatus === 'rejected').length,
    unsubmitted: allRows.filter((item) => item.verificationStatus === 'unsubmitted').length,
  }

  const filtered = allRows.filter((item) => {
    const matchesStatus = !status || status === 'all' || item.verificationStatus === status
    if (!matchesStatus) return false
    if (!search) return true
    const haystack = [
      item.centerName,
      item.city,
      item.address,
      item.provider?.name || '',
      item.provider?.email || '',
      ...(item.coverageAreas || []),
    ].join(' ').toLowerCase()
    return haystack.includes(search)
  })

  res.json({
    records: filtered,
    counts,
    liveMonitoringStatus: LIVE_STREAMING_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
    demo: false,
  })
}))

router.patch('/cctv/:centerId/verify', asyncRoute(async (req, res) => {
  await connectMongoose()
  const centerId = recordId(req.params.centerId, 'Center ID')
  const decision = req.body?.decision
  if (!['approved', 'rejected'].includes(decision)) {
    throw new HttpError(400, 'Choose approve or reject for CCTV verification.')
  }
  const remarks = typeof req.body?.remarks === 'string' ? req.body.remarks.trim() : ''
  if (remarks.length > 1000) {
    throw new HttpError(400, 'Verification remarks must be 1000 characters or fewer.')
  }
  if (decision === 'rejected' && remarks.length < 5) {
    throw new HttpError(400, 'Add verification remarks (at least 5 characters) before rejecting CCTV details.')
  }

  const [center, record] = await Promise.all([
    Center.findById(centerId).populate('providerId', 'name email phone').lean(),
    Cctv.findOne({ centerId }),
  ])
  if (!center) throw new HttpError(404, 'Daycare center not found.')
  if (!record) throw new HttpError(409, 'This center has not submitted CCTV details yet.')

  const now = new Date()
  record.verificationStatus = decision
  record.verificationRemarks = remarks
  record.verifiedAt = now
  record.verifiedBy = req.admin.email
  record.verificationHistory.unshift({
    id: randomUUID(),
    action: decision,
    status: decision,
    remarks: remarks || (decision === 'approved' ? 'Verified and approved by admin.' : ''),
    actorRole: 'admin',
    actorLabel: req.admin.email,
    createdAt: now,
  })
  record.verificationHistory = record.verificationHistory.slice(0, 50)
  await record.save()

  res.json({
    record: toAdminCctv(record, center, center.providerId),
    message: `CCTV details ${decision}.`,
    demo: false,
  })
}))

router.patch('/cctv/:centerId/remarks', asyncRoute(async (req, res) => {
  await connectMongoose()
  const centerId = recordId(req.params.centerId, 'Center ID')
  const remarks = inputString(req.body?.remarks, 'Verification remarks', 1000)

  const [center, record] = await Promise.all([
    Center.findById(centerId).populate('providerId', 'name email phone').lean(),
    Cctv.findOne({ centerId }),
  ])
  if (!center) throw new HttpError(404, 'Daycare center not found.')
  if (!record) throw new HttpError(404, 'CCTV record not found for this center.')

  record.verificationRemarks = remarks
  record.verifiedBy = req.admin.email
  record.verificationHistory.unshift({
    id: randomUUID(),
    action: record.verificationStatus === 'rejected' ? 'rejected' : record.verificationStatus === 'approved' ? 'approved' : 'updated',
    status: record.verificationStatus,
    remarks: `Remarks updated: ${remarks}`,
    actorRole: 'admin',
    actorLabel: req.admin.email,
    createdAt: new Date(),
  })
  record.verificationHistory = record.verificationHistory.slice(0, 50)
  await record.save()

  res.json({
    record: toAdminCctv(record, center, center.providerId),
    message: 'Verification remarks updated.',
    demo: false,
  })
}))

router.delete('/cctv/:centerId/history/:entryId', asyncRoute(async (req, res) => {
  await connectMongoose()
  const centerId = recordId(req.params.centerId, 'Center ID')
  const entryId = inputString(req.params.entryId, 'History entry ID', 100)

  const [center, record] = await Promise.all([
    Center.findById(centerId).populate('providerId', 'name email phone').lean(),
    Cctv.findOne({ centerId }),
  ])
  if (!center) throw new HttpError(404, 'Daycare center not found.')
  if (!record) throw new HttpError(404, 'CCTV record not found for this center.')

  const previousLength = record.verificationHistory.length
  record.verificationHistory = record.verificationHistory.filter((item) => item.id !== entryId)
  if (record.verificationHistory.length === previousLength) {
    throw new HttpError(404, 'Verification history entry not found.')
  }
  await record.save()

  res.json({
    record: toAdminCctv(record, center, center.providerId),
    message: 'Verification history entry removed.',
    demo: false,
  })
}))

router.use((req, res) => {
  res.status(404).json({ error: 'Admin API endpoint not found.' })
})

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON.' })
  if (error?.name === 'CastError' || error?.name === 'ValidationError') return res.status(400).json({ error: 'One or more fields are invalid.' })
  if (error?.code === 11000) return res.status(409).json({ error: 'The requested record already exists.' })
  process.stderr.write(`Admin API internal error (${error?.name || 'Error'}).\n`)
  res.status(500).json({ error: 'An unexpected admin API error occurred.' })
})

export default api
