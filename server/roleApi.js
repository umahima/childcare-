import express from 'express'
import multer from 'multer'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { HttpError } from './httpError.js'
import { connectMongoose } from './mongooseDatabase.js'
import Booking from './models/Booking.js'
import CapacitySlot from './models/CapacitySlot.js'
import Cctv from './models/Cctv.js'
import Caregiver from './models/Caregiver.js'
import Center from './models/Center.js'
import ChildProfile from './models/ChildProfile.js'
import ChildTimeSlot from './models/ChildTimeSlot.js'
import Payment from './models/Payment.js'
import Notification from './models/Notification.js'
import ProviderProfile from './models/ProviderProfile.js'
import Review from './models/Review.js'
import User from './models/User.js'
import {
  LIVE_STREAMING_NOTICE,
  PRIVACY_NOTICE,
  RECOMMENDED_COVERAGE_AREAS,
  toParentVerifiedCctv,
  toProviderCctv,
  validateCctvInput,
} from './cctvHelpers.js'
import {
  asyncRoute,
  authenticateUser,
  clearAuthCookie,
  createAuthToken,
  createPasswordResetToken,
  dummyPasswordCheck,
  hashPassword,
  hashPasswordResetToken,
  loginIsLimited,
  publicUser,
  recordLoginAttempt,
  requireRole,
  requireSameOrigin,
  setAuthCookie,
  verifyPassword,
} from './roleAuth.js'

const api = express()
const router = express.Router()
const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 4, parts: 6 },
})
const documentKinds = new Set(['identity', 'business-registration', 'safety-plan', 'qualification', 'other'])
const dayLabels = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const allowedServices = new Set(['Day Care', 'Crèche', 'Night Care', 'Emergency Care', 'Babysitting'])
const allowedAges = new Set(['Infant', 'Toddler', 'Preschool'])
const uploadDirectory = resolve(process.cwd(), process.env.PRIVATE_UPLOAD_DIR || 'private_uploads')

function text(value, field, max = 250, { optional = false } = {}) {
  if (optional && (value === undefined || value === null || value === '')) return ''
  if (typeof value !== 'string') throw new HttpError(400, `${field} is required.`)
  const result = value.trim()
  if (!result || result.length > max) throw new HttpError(400, `${field} must be between 1 and ${max} characters.`)
  return result
}

function objectId(value, field) {
  if (!mongoose.isValidObjectId(value)) throw new HttpError(400, `${field} is invalid.`)
  return new mongoose.Types.ObjectId(value)
}

function validDate(value, field) {
  if (typeof value !== 'string' || !datePattern.test(value)) throw new HttpError(400, `${field} must be a valid YYYY-MM-DD date.`)
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new HttpError(400, `${field} must be a valid YYYY-MM-DD date.`)
  }
  return value
}

function toMinutes(value, field, allowEndOfDay = false) {
  if (allowEndOfDay && value === '24:00') return 24 * 60
  if (typeof value !== 'string' || !timePattern.test(value)) throw new HttpError(400, `${field} must use 24-hour HH:MM time.`)
  const [hour, minute] = value.split(':').map(Number)
  if (minute % 15 !== 0) throw new HttpError(400, `${field} must be on a 15-minute interval.`)
  return hour * 60 + minute
}

function parseStringList(value, allowed, field) {
  if (!Array.isArray(value) || value.length > allowed.size) throw new HttpError(400, `${field} must be a list of supported options.`)
  const items = [...new Set(value.map((item) => text(item, field, 60)))]
  if (items.some((item) => !allowed.has(item))) throw new HttpError(400, `${field} contains an unsupported option.`)
  return items
}

function parseAvailability(value) {
  if (!Array.isArray(value) || value.length !== 7) throw new HttpError(400, 'Availability must define all seven days of the week.')
  const seen = new Set()
  return value.map((item) => {
    if (typeof item?.active !== 'boolean') throw new HttpError(400, 'Each availability day must include an active flag.')
    const dayOfWeek = Number(item?.dayOfWeek)
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6 || seen.has(dayOfWeek)) {
      throw new HttpError(400, 'Availability must contain each weekday exactly once.')
    }
    seen.add(dayOfWeek)
    const start = text(item.startTime, 'Opening time', 5)
    const end = text(item.endTime, 'Closing time', 5)
    const startMinute = toMinutes(start, 'Opening time')
    const endMinute = toMinutes(end, 'Closing time', true)
    if (endMinute <= startMinute) throw new HttpError(400, `${dayLabels[dayOfWeek]} closing time must be after opening time.`)
    return { dayOfWeek, active: item.active, startTime: start, endTime: end }
  }).sort((a, b) => a.dayOfWeek - b.dayOfWeek)
}

function requiredNumber(value, field, min, max) {
  const number = Number(value)
  if (!Number.isFinite(number) || number < min || number > max) throw new HttpError(400, `${field} must be between ${min} and ${max}.`)
  return number
}

function centerInput(body, current = null) {
  const source = { ...(current || {}), ...(body || {}) }
  if (typeof source.hours247 !== 'boolean') throw new HttpError(400, '24×7 availability must be true or false.')
  const serviceTypes = parseStringList(source.serviceTypes, allowedServices, 'Services')
  const ageGroups = parseStringList(source.ageGroups, allowedAges, 'Age groups')
  if (!serviceTypes.length || !ageGroups.length) throw new HttpError(400, 'Select at least one service and one age group.')
  const availability = parseAvailability(source.availability)
  if (source.hours247 && availability.some((day) => !day.active || day.startTime !== '00:00' || day.endTime !== '24:00')) {
    throw new HttpError(400, '24×7 centers must be open from 00:00 to 24:00 every day.')
  }
  return {
    name: text(source.name, 'Center name', 120),
    description: text(source.description, 'Description', 2000, { optional: true }),
    address: text(source.address, 'Address', 240),
    city: text(source.city, 'City', 80),
    pinCode: text(source.pinCode, 'PIN code', 12),
    serviceTypes,
    ageGroups,
    hours247: source.hours247,
    capacity: requiredNumber(source.capacity, 'Capacity', 1, 500),
    hourlyPrice: requiredNumber(source.hourlyPrice, 'Hourly price', 0, 100000),
    dailyPrice: requiredNumber(source.dailyPrice, 'Daily price', 0, 1000000),
    monthlyPrice: requiredNumber(source.monthlyPrice, 'Monthly price', 0, 10000000),
    availability,
    holidays: Array.isArray(source.holidays)
      ? [...new Set(source.holidays.map((date) => validDate(date, 'Holiday date')))].slice(0, 100)
      : [],
  }
}

function toPublicCenter(center, cctvRecord = null) {
  const item = center.toObject ? center.toObject() : center
  return {
    id: String(item._id),
    name: item.name,
    description: item.description,
    address: item.address,
    city: item.city,
    pinCode: item.pinCode,
    serviceTypes: item.serviceTypes,
    ageGroups: item.ageGroups,
    hours247: item.hours247,
    capacity: item.capacity,
    pricing: { hourly: item.hourlyPrice, daily: item.dailyPrice, monthly: item.monthlyPrice },
    availability: item.availability,
    holidays: item.holidays || [],
    status: item.status,
    cctv: toParentVerifiedCctv(cctvRecord),
    ...(item.feedback ? { feedback: item.feedback } : {}),
  }
}

function dateOffset(date, offset) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10)
}

function isTodayOrFuture(date) {
  return date >= new Date().toISOString().slice(0, 10)
}

function slotsBetween(date, startTime, endTime) {
  const start = toMinutes(startTime, 'Start time')
  const end = toMinutes(endTime, 'End time', true)
  if (end <= start) throw new HttpError(400, 'End time must be after start time.')
  const slots = []
  for (let minute = start; minute < end; minute += 15) {
    slots.push({ date, time: `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}` })
  }
  return slots
}

function validateSchedule(center, date, startTime, endTime, requireWholeDay = false) {
  if (center.holidays.includes(date)) throw new HttpError(409, 'The center is closed on the selected date.')
  const dayOfWeek = new Date(`${date}T00:00:00.000Z`).getUTCDay()
  const schedule = center.availability.find((item) => item.dayOfWeek === dayOfWeek && item.active)
  if (!schedule) throw new HttpError(409, 'The center is not available on the selected date.')
  const start = toMinutes(startTime, 'Start time')
  const end = toMinutes(endTime, 'End time', true)
  if (start < toMinutes(schedule.startTime, 'Center opening time') || end > toMinutes(schedule.endTime, 'Center closing time', true)) {
    throw new HttpError(409, 'The selected time is outside the center opening hours.')
  }
  if (requireWholeDay && (startTime !== schedule.startTime || endTime !== schedule.endTime)) {
    throw new HttpError(400, 'Daily and monthly plans must use the center’s full published opening hours.')
  }
  return slotsBetween(date, startTime, endTime)
}

function createBookingSlots(center, body) {
  const plan = body.plan
  if (!['hourly', 'daily', 'monthly'].includes(plan)) throw new HttpError(400, 'Choose an hourly, daily, or monthly plan.')
  const startDate = validDate(body.startDate || body.date, 'Start date')
  const endDate = validDate(body.endDate || body.date || startDate, 'End date')
  if (!isTodayOrFuture(startDate)) throw new HttpError(400, 'Bookings must start today or later.')
  if (endDate < startDate) throw new HttpError(400, 'End date must be on or after start date.')
  const dayCount = Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000) + 1
  if (plan === 'hourly' && dayCount !== 1) throw new HttpError(400, 'Hourly bookings must be for one day.')
  if (plan === 'daily' && dayCount !== 1) throw new HttpError(400, 'Daily bookings must be for one day.')
  if (plan === 'monthly' && (dayCount > 31 || dayCount < 28)) throw new HttpError(400, 'Monthly bookings must cover 28 to 31 consecutive days.')

  const slots = []
  if (plan === 'hourly') {
    if (!body.startTime || !body.endTime) throw new HttpError(400, 'Choose a start and end time for hourly care.')
    const duration = toMinutes(body.endTime, 'End time', true) - toMinutes(body.startTime, 'Start time')
    if (duration < 60 || duration > 12 * 60) throw new HttpError(400, 'Hourly bookings must be between 1 and 12 hours.')
    slots.push(...validateSchedule(center, startDate, body.startTime, body.endTime))
  } else {
    for (let offset = 0; offset < dayCount; offset += 1) {
      const date = dateOffset(startDate, offset)
      if (center.holidays.includes(date)) continue
      const weekday = new Date(`${date}T00:00:00.000Z`).getUTCDay()
      const schedule = center.availability.find((item) => item.dayOfWeek === weekday && item.active)
      if (!schedule) continue
      slots.push(...validateSchedule(center, date, schedule.startTime, schedule.endTime, true))
    }
    if (!slots.length) throw new HttpError(409, 'The center has no open days during the selected period.')
  }
  return { plan, startDate, endDate, slots }
}

async function releaseBookingSlots(booking) {
  const bookingId = booking._id
  await Promise.all([
    CapacitySlot.updateMany({ bookingIds: bookingId }, { $pull: { bookingIds: bookingId } }),
    ChildTimeSlot.deleteMany({ bookingId }),
  ])
}

async function reserveBookingSlots(center, childId, bookingId, slots) {
  const capacityOperations = slots.map(({ date, time }) => {
    const id = `${center._id}:${date}:${time}`
    return {
      updateOne: {
        filter: { _id: id },
        update: { $setOnInsert: { centerId: center._id, date, time, bookingIds: [] } },
        upsert: true,
      },
    }
  })
  for (let offset = 0; offset < capacityOperations.length; offset += 500) {
    await CapacitySlot.bulkWrite(capacityOperations.slice(offset, offset + 500), { ordered: false })
  }

  const childSlots = slots.map(({ date, time }) => ({ childId, date, time, bookingId }))
  try {
    for (let offset = 0; offset < childSlots.length; offset += 500) {
      await ChildTimeSlot.insertMany(childSlots.slice(offset, offset + 500), { ordered: true })
    }
  } catch (error) {
    await ChildTimeSlot.deleteMany({ bookingId })
    if (error?.code === 11000 || error?.writeErrors?.some((item) => item.code === 11000)) {
      throw new HttpError(409, 'This child already has a booking that overlaps the selected time.')
    }
    throw error
  }

  const bookingOperations = slots.map(({ date, time }) => ({
    updateOne: {
      filter: { _id: `${center._id}:${date}:${time}`, $expr: { $lt: [{ $size: '$bookingIds' }, center.capacity] } },
      update: { $addToSet: { bookingIds: bookingId } },
    },
  }))
  try {
    let matchedCount = 0
    for (let offset = 0; offset < bookingOperations.length; offset += 500) {
      const result = await CapacitySlot.bulkWrite(bookingOperations.slice(offset, offset + 500), { ordered: true })
      matchedCount += result.matchedCount
    }
    if (matchedCount !== slots.length) throw new HttpError(409, 'One or more selected time slots no longer have capacity.')
  } catch (error) {
    await Promise.all([
      CapacitySlot.updateMany({ bookingIds: bookingId }, { $pull: { bookingIds: bookingId } }),
      ChildTimeSlot.deleteMany({ bookingId }),
    ])
    throw error
  }
}

function checkUploadSignature(file) {
  if (!file) throw new HttpError(400, 'Choose a document to upload.')
  const bytes = file.buffer
  const isPdf = file.mimetype === 'application/pdf' && bytes.subarray(0, 5).toString('ascii') === '%PDF-'
  const isPng = file.mimetype === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const isJpeg = file.mimetype === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (!isPdf && !isPng && !isJpeg) throw new HttpError(400, 'Upload a valid PDF, JPEG, or PNG document.')
}

function safeOriginalName(value) {
  const name = basename(String(value || 'document').replace(/[\\/]/g, '_')).replace(/[^\w .()-]/g, '').trim()
  return (name || 'document').slice(0, 160)
}

api.disable('x-powered-by')
api.use(express.json({ limit: '100kb' }))
api.use(router)

router.get('/health', (req, res) => res.json({ service: 'little-steps-api', databaseConfigured: Boolean(process.env.MONGODB_URI?.trim()) }))

router.post('/auth/register', requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const role = req.body?.role
  if (!['parent', 'provider'].includes(role)) throw new HttpError(400, 'Choose a parent or provider account.')
  const name = text(req.body?.name, 'Name', 100)
  const email = text(req.body?.email, 'Email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.')
  const phone = text(req.body?.phone, 'Phone number', 20)
  if (!/^\+?[0-9 ()-]{8,20}$/.test(phone)) throw new HttpError(400, 'Enter a valid phone number.')
  const address = text(req.body?.address || '', 'Address', 250, { optional: true })
  const password = req.body?.password
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw new HttpError(400, 'Password must be between 12 and 128 characters.')
  }
  const providerCenterName = role === 'provider' ? text(req.body?.centerName, 'Center name', 120) : ''
  const user = new User({ name, email, phone, address, role, passwordHash: await hashPassword(password) })
  try {
    await user.save()
    let provider
    if (role === 'provider') {
      provider = await ProviderProfile.create({ userId: user._id, centerName: providerCenterName })
    }
    setAuthCookie(res, createAuthToken(user))
    res.status(201).json({
      user: publicUser(user, provider ? { status: provider.status, centerName: provider.centerName } : null),
      message: role === 'provider' ? 'Provider account created. Verification is required before centers can receive bookings.' : 'Parent account created.',
    })
  } catch (error) {
    if (user._id) await User.deleteOne({ _id: user._id }).catch(() => {})
    if (error?.code === 11000) throw new HttpError(409, 'An account with this email already exists.')
    throw error
  }
}))

router.post('/auth/login', requireSameOrigin, asyncRoute(async (req, res) => {
  const ip = req.ip || 'unknown'
  if (loginIsLimited(ip)) throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.')
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!email || email.length > 254 || !password || password.length > 128) {
    recordLoginAttempt(ip)
    await dummyPasswordCheck('invalid password')
    throw new HttpError(401, 'Email or password is incorrect.')
  }
  await connectMongoose()
  const user = await User.findOne({ email, disabled: false }).select('+passwordHash')
  const verified = user ? await verifyPassword(password, user.passwordHash) : await dummyPasswordCheck(password)
  if (!user || !verified) {
    recordLoginAttempt(ip)
    throw new HttpError(401, 'Email or password is incorrect.')
  }
  recordLoginAttempt(ip, true)
  const provider = user.role === 'provider'
    ? await ProviderProfile.findOne({ userId: user._id }).select('status feedback centerName').lean()
    : null
  setAuthCookie(res, createAuthToken(user))
  res.json({ user: publicUser(user, provider), message: 'Signed in successfully.' })
}))

router.post('/auth/password-reset/request', requireSameOrigin, asyncRoute(async (req, res) => {
  const ip = req.ip || 'unknown'
  if (loginIsLimited(ip)) throw new HttpError(429, 'Too many requests. Try again in 15 minutes.')
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.')
  await connectMongoose()
  const user = await User.findOne({ email, disabled: false }).select('+passwordResetTokenHash +passwordResetExpiresAt')
  let developmentToken = ''
  if (user) {
    const reset = createPasswordResetToken()
    user.passwordResetTokenHash = reset.hash
    user.passwordResetExpiresAt = reset.expiresAt
    await user.save()
    developmentToken = process.env.NODE_ENV === 'production' ? '' : reset.token
  }
  res.status(202).json({ message: 'If that account exists, password reset instructions have been created.', ...(developmentToken ? { developmentToken } : {}) })
}))

router.post('/auth/password-reset/confirm', requireSameOrigin, asyncRoute(async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : ''
  const password = req.body?.password
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new HttpError(400, 'The reset link is invalid or expired.')
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) throw new HttpError(400, 'Password must be between 12 and 128 characters.')
  await connectMongoose()
  const user = await User.findOne({ passwordResetTokenHash: hashPasswordResetToken(token), passwordResetExpiresAt: { $gt: new Date() }, disabled: false }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt')
  if (!user) throw new HttpError(400, 'The reset link is invalid or expired.')
  user.passwordHash = await hashPassword(password)
  user.passwordResetTokenHash = ''
  user.passwordResetExpiresAt = null
  await user.save()
  setAuthCookie(res, createAuthToken(user))
  const provider = user.role === 'provider' ? await ProviderProfile.findOne({ userId: user._id }).select('status feedback centerName').lean() : null
  res.json({ user: publicUser(user, provider), message: 'Password reset successfully.' })
}))

router.get('/auth/me', authenticateUser, (req, res) => res.json({ user: req.user }))

router.post('/auth/logout', requireSameOrigin, authenticateUser, (req, res) => {
  clearAuthCookie(res)
  res.status(204).end()
})

router.get('/centers', asyncRoute(async (req, res) => {
  await connectMongoose()
  const filter = { status: 'approved' }
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : ''
  const location = typeof req.query.location === 'string' ? req.query.location.trim() : ''
  const pinCode = typeof req.query.pinCode === 'string' ? req.query.pinCode.trim() : ''
  if (city.length > 80 || location.length > 80 || pinCode.length > 12) throw new HttpError(400, 'City, location, or PIN code is too long.')
  if (city) filter.city = new RegExp(city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  else if (location) {
    const locationPattern = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ city: locationPattern }, { address: locationPattern }, { pinCode: locationPattern }]
  }
  if (pinCode) filter.pinCode = pinCode
  if (req.query.hours247 !== undefined) {
    if (!['true', 'false'].includes(req.query.hours247)) throw new HttpError(400, '24×7 availability must be true or false.')
    filter.hours247 = req.query.hours247 === 'true'
  }
  if (typeof req.query.service === 'string') {
    if (!allowedServices.has(req.query.service)) throw new HttpError(400, 'Choose a supported childcare service.')
    filter.serviceTypes = req.query.service
  }
  if (typeof req.query.ageGroup === 'string') {
    if (!allowedAges.has(req.query.ageGroup)) throw new HttpError(400, 'Choose a supported age group.')
    filter.ageGroups = req.query.ageGroup
  }
  const minPrice = req.query.minPrice === undefined ? undefined : Number(req.query.minPrice)
  const maxPrice = req.query.maxPrice === undefined ? undefined : Number(req.query.maxPrice)
  if ((minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) || (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
    throw new HttpError(400, 'Price filters must be non-negative numbers.')
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) throw new HttpError(400, 'Minimum price cannot exceed maximum price.')
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.hourlyPrice = {}
    if (minPrice !== undefined) filter.hourlyPrice.$gte = minPrice
    if (maxPrice !== undefined) filter.hourlyPrice.$lte = maxPrice
  }
  const verifiedProviders = await ProviderProfile.find({ status: 'approved' }).select('userId').lean()
  const enabledUsers = await User.find({ _id: { $in: verifiedProviders.map((item) => item.userId) }, disabled: false }).select('_id').lean()
  filter.providerId = { $in: enabledUsers.map((item) => item._id) }
  const centers = await Center.find(filter).limit(100).sort({ createdAt: -1 }).lean()
  const approvedCctvs = centers.length
    ? await Cctv.find({ centerId: { $in: centers.map((item) => item._id) }, verificationStatus: 'approved' }).lean()
    : []
  const cctvByCenterId = new Map(approvedCctvs.map((item) => [String(item.centerId), item]))
  res.json({ centers: centers.map((item) => toPublicCenter(item, cctvByCenterId.get(String(item._id)) || null)), demo: false })
}))

router.get('/centers/:centerId', asyncRoute(async (req, res) => {
  await connectMongoose()
  const centerId = objectId(req.params.centerId, 'Center ID')
  const center = await Center.findOne({ _id: centerId, status: 'approved' }).lean()
  if (!center) throw new HttpError(404, 'Approved childcare center not found.')
  const provider = await ProviderProfile.findOne({ userId: center.providerId, status: 'approved' }).select('userId').lean()
  const user = provider ? await User.findOne({ _id: center.providerId, disabled: false }).select('_id').lean() : null
  if (!user) throw new HttpError(404, 'Approved childcare center not found.')
  const approvedCctv = await Cctv.findOne({ centerId: center._id, verificationStatus: 'approved' }).lean()
  const reviews = await Review.find({ centerId, status: 'approved' }).populate('parentId', 'name').sort({ createdAt: -1 }).limit(50).lean()
  const count = reviews.length
  const averageRating = count ? Math.round((reviews.reduce((sum, item) => sum + item.rating, 0) / count) * 10) / 10 : null
  res.json({ center: { ...toPublicCenter(center, approvedCctv), reviewSummary: { averageRating, count }, reviews: reviews.map((item) => ({ id: String(item._id), rating: item.rating, comment: item.comment, parentName: item.parentId?.name || 'Little Steps parent', createdAt: item.createdAt })) }, demo: false })
}))

router.use(authenticateUser)

router.get('/parent/profile', requireRole('parent'), (req, res) => {
  res.json({ profile: { id: req.user.id, name: req.user.name, email: req.user.email, phone: req.user.phone, address: req.user.address }, demo: false })
})

router.get('/parent/notifications', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const notifications = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean()
  res.json({ notifications: notifications.map((item) => ({ id: String(item._id), title: item.title, message: item.message, type: item.type, read: Boolean(item.readAt), createdAt: item.createdAt })), demo: false })
}))

router.patch('/parent/notifications/:notificationId/read', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const item = await Notification.findOneAndUpdate({ _id: objectId(req.params.notificationId, 'Notification ID'), userId: req.user.id }, { $set: { readAt: new Date() } }, { returnDocument: 'after' })
  if (!item) throw new HttpError(404, 'Notification not found.')
  res.json({ notification: { id: String(item._id), read: true }, demo: false })
}))

router.get('/parent/reviews', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const reviews = await Review.find({ parentId: req.user.id }).populate('centerId', 'name').sort({ createdAt: -1 }).lean()
  res.json({ reviews: reviews.map((item) => ({ id: String(item._id), bookingId: String(item.bookingId), centerId: item.centerId ? String(item.centerId._id) : '', centerName: item.centerId?.name || 'Unavailable', rating: item.rating, comment: item.comment, status: item.status, createdAt: item.createdAt })), demo: false })
}))

router.post('/parent/reviews', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const bookingId = objectId(req.body?.bookingId, 'Booking ID')
  const rating = Number(req.body?.rating)
  const comment = text(req.body?.comment, 'Review', 1000)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Rating must be between 1 and 5.')
  const booking = await Booking.findOne({ _id: bookingId, parentId: req.user.id, status: 'completed' }).populate('centerId', 'name')
  if (!booking) throw new HttpError(409, 'Only completed bookings can be reviewed.')
  try {
    const review = await Review.create({ parentId: req.user.id, centerId: booking.centerId._id, bookingId, rating, comment, status: 'pending' })
    await Notification.create({ userId: booking.providerId, title: 'New parent review', message: `A family submitted a ${rating}-star review for ${booking.centerId.name}.`, type: 'review' })
    res.status(201).json({ review: { id: String(review._id), bookingId: String(bookingId), centerId: String(booking.centerId._id), centerName: booking.centerId.name, rating, comment, status: review.status, createdAt: review.createdAt }, demo: false })
  } catch (error) {
    if (error?.code === 11000) throw new HttpError(409, 'You have already reviewed this booking.')
    throw error
  }
}))

router.patch('/parent/profile', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const updates = {}
  if (req.body?.name !== undefined) updates.name = text(req.body.name, 'Name', 100)
  if (req.body?.phone !== undefined) {
    updates.phone = text(req.body.phone, 'Phone number', 20)
    if (!/^\+?[0-9 ()-]{8,20}$/.test(updates.phone)) throw new HttpError(400, 'Enter a valid phone number.')
  }
  if (req.body?.address !== undefined) updates.address = text(req.body.address, 'Address', 250, { optional: true })
  if (req.body?.email !== undefined) {
    updates.email = text(req.body.email, 'Email', 254).toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) throw new HttpError(400, 'Enter a valid email address.')
  }
  if (!Object.keys(updates).length) throw new HttpError(400, 'Provide at least one profile field to update.')
  try {
    const user = await User.findOneAndUpdate({ _id: req.user.id, role: 'parent' }, { $set: updates }, { returnDocument: 'after', runValidators: true })
      .select('name email phone address')
      .lean()
    if (!user) throw new HttpError(404, 'Parent account not found.')
    Object.assign(req.user, user)
    res.json({ profile: { id: req.user.id, name: user.name, email: user.email, phone: user.phone, address: user.address || '' }, demo: false })
  } catch (error) {
    if (error?.code === 11000) throw new HttpError(409, 'An account with this email already exists.')
    throw error
  }
}))

router.get('/parent/children', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const children = await ChildProfile.find({ parentId: req.user.id }).sort({ createdAt: 1 }).lean()
  res.json({ children: children.map((item) => ({ id: String(item._id), name: item.name, dateOfBirth: item.dateOfBirth, notes: item.notes })), demo: false })
}))

router.post('/parent/children', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const name = text(req.body?.name, 'Child name', 80)
  const dateOfBirth = validDate(req.body?.dateOfBirth, 'Date of birth')
  if (dateOfBirth > new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'Date of birth cannot be in the future.')
  const notes = text(req.body?.notes, 'Notes', 1000, { optional: true })
  const child = await ChildProfile.create({ parentId: req.user.id, name, dateOfBirth, notes })
  res.status(201).json({ child: { id: String(child._id), name: child.name, dateOfBirth: child.dateOfBirth, notes: child.notes }, demo: false })
}))

router.patch('/parent/children/:childId', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const childId = objectId(req.params.childId, 'Child ID')
  const updates = {}
  if (req.body?.name !== undefined) updates.name = text(req.body.name, 'Child name', 80)
  if (req.body?.dateOfBirth !== undefined) updates.dateOfBirth = validDate(req.body.dateOfBirth, 'Date of birth')
  if (req.body?.notes !== undefined) updates.notes = text(req.body.notes, 'Notes', 1000, { optional: true })
  if (updates.dateOfBirth > new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'Date of birth cannot be in the future.')
  if (!Object.keys(updates).length) throw new HttpError(400, 'Provide at least one child profile field to update.')
  const child = await ChildProfile.findOneAndUpdate({ _id: childId, parentId: req.user.id }, { $set: updates }, { returnDocument: 'after', runValidators: true })
  if (!child) throw new HttpError(404, 'Child profile not found.')
  res.json({ child: { id: String(child._id), name: child.name, dateOfBirth: child.dateOfBirth, notes: child.notes }, demo: false })
}))

router.delete('/parent/children/:childId', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const childId = objectId(req.params.childId, 'Child ID')
  const activeBooking = await Booking.exists({ childId, parentId: req.user.id, status: { $in: ['pending', 'confirmed'] }, endDate: { $gte: new Date().toISOString().slice(0, 10) } })
  if (activeBooking) throw new HttpError(409, 'Cancel or complete active bookings before removing this child profile.')
  const child = await ChildProfile.findOneAndDelete({ _id: childId, parentId: req.user.id })
  if (!child) throw new HttpError(404, 'Child profile not found.')
  res.status(204).end()
}))

router.get('/parent/bookings', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const bookings = await Booking.find({ parentId: req.user.id }).populate('centerId', 'name city').populate('childId', 'name').sort({ createdAt: -1 }).limit(200).lean()
  res.json({ bookings: bookings.map((item) => ({
    id: String(item._id),
    centerId: item.centerId ? String(item.centerId._id) : '',
    childId: item.childId ? String(item.childId._id) : '',
    child: item.childId?.name || 'Removed child',
    center: item.centerId?.name || 'Unavailable center',
    city: item.centerId?.city || '',
    plan: item.plan,
    startDate: item.startDate,
    endDate: item.endDate,
    startTime: item.startTime,
    endTime: item.endTime,
    service: item.service,
    amount: item.amount,
    status: item.status,
    paymentStatus: item.paymentStatus || 'unpaid',
    paymentId: item.paymentId ? String(item.paymentId) : null,
  })), demo: false })
}))

router.post('/parent/bookings', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const childId = objectId(req.body?.childId, 'Child ID')
  const centerId = objectId(req.body?.centerId, 'Center ID')
  const child = await ChildProfile.findOne({ _id: childId, parentId: req.user.id }).lean()
  if (!child) throw new HttpError(404, 'Child profile not found.')
  const center = await Center.findOne({ _id: centerId, status: 'approved' })
  if (!center) throw new HttpError(404, 'Approved childcare center not found.')
  const provider = await ProviderProfile.findOne({ userId: center.providerId, status: 'approved' }).lean()
  if (!provider) throw new HttpError(409, 'Only centers owned by verified providers can accept bookings.')
  const providerAccount = await User.findOne({ _id: center.providerId, disabled: false }).select('_id').lean()
  if (!providerAccount) throw new HttpError(409, 'The center provider account is not available for bookings.')
  const selection = createBookingSlots(center, req.body || {})
  const amount = selection.plan === 'hourly'
    ? center.hourlyPrice * ((toMinutes(req.body.endTime, 'End time', true) - toMinutes(req.body.startTime, 'Start time')) / 60)
    : selection.plan === 'daily' ? center.dailyPrice : center.monthlyPrice
  if (amount <= 0) throw new HttpError(409, 'This center has not configured a price for the selected plan.')
  const service = text(req.body?.service || center.serviceTypes[0], 'Service', 80)
  if (!center.serviceTypes.includes(service)) throw new HttpError(400, 'Choose a service offered by this center.')
  const booking = new Booking({
    parentId: req.user.id,
    childId,
    centerId: center._id,
    providerId: center.providerId,
    plan: selection.plan,
    startDate: selection.startDate,
    endDate: selection.endDate,
    startTime: selection.plan === 'hourly' ? req.body.startTime : '',
    endTime: selection.plan === 'hourly' ? req.body.endTime : '',
    service,
    amount,
    slotKeys: selection.slots.map(({ date, time }) => `${date}:${time}`),
  })
  await booking.validate()
  await reserveBookingSlots(center, child._id, booking._id, selection.slots)
  try {
    await booking.save()
  } catch (error) {
    await releaseBookingSlots(booking)
    throw error
  }
  res.status(201).json({
    booking: {
      id: String(booking._id),
      center: center.name,
      child: child.name,
      plan: booking.plan,
      startDate: booking.startDate,
      endDate: booking.endDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      amount: booking.amount,
      status: booking.status,
    },
    message: 'Booking request saved. It remains pending until the provider responds.',
    demo: false,
  })
}))

router.post('/parent/bookings/:bookingId/cancel', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const bookingId = objectId(req.params.bookingId, 'Booking ID')
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, parentId: req.user.id, status: { $in: ['pending', 'confirmed'] } },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after' },
  )
  if (!booking) throw new HttpError(409, 'This booking cannot be cancelled.')
  await releaseBookingSlots(booking)
  res.json({ bookingId: String(booking._id), status: booking.status, demo: false })
}))

router.get('/parent/cctv', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const verifiedProviders = await ProviderProfile.find({ status: 'approved' }).select('userId').lean()
  const enabledUsers = await User.find({ _id: { $in: verifiedProviders.map((item) => item.userId) }, disabled: false }).select('_id').lean()
  const centerFilter = { status: 'approved', providerId: { $in: enabledUsers.map((item) => item._id) } }

  const city = typeof req.query.city === 'string' ? req.query.city.trim().slice(0, 80) : ''
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : ''
  if (city) centerFilter.city = new RegExp(city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    centerFilter.$or = [{ name: pattern }, { city: pattern }, { address: pattern }]
  }

  const centers = await Center.find(centerFilter).sort({ createdAt: -1 }).limit(100).lean()
  const approvedCctvs = centers.length
    ? await Cctv.find({ centerId: { $in: centers.map((item) => item._id) }, verificationStatus: 'approved' }).lean()
    : []
  const cctvByCenterId = new Map(approvedCctvs.map((item) => [String(item.centerId), item]))

  let records = centers.map((center) => ({
    centerId: String(center._id),
    centerName: center.name,
    city: center.city,
    address: center.address,
    pinCode: center.pinCode,
    hours247: center.hours247,
    cctv: toParentVerifiedCctv(cctvByCenterId.get(String(center._id)) || null),
  }))

  if (req.query.verifiedOnly === 'true') {
    records = records.filter((item) => item.cctv.verified)
  }
  if (req.query.installed === 'true') {
    records = records.filter((item) => item.cctv.verified && item.cctv.cctvInstalled)
  } else if (req.query.installed === 'false') {
    records = records.filter((item) => item.cctv.verified && !item.cctv.cctvInstalled)
  }
  if (typeof req.query.availability === 'string' && ['available', 'partial', 'unavailable'].includes(req.query.availability)) {
    records = records.filter((item) => item.cctv.verified && item.cctv.availabilityStatus === req.query.availability)
  }

  res.json({
    records,
    liveMonitoringStatus: LIVE_STREAMING_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
    demo: false,
  })
}))

router.get('/parent/payments', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const payments = await Payment.find({ parentId: req.user.id })
    .populate({
      path: 'bookingId',
      select: 'plan startDate endDate startTime endTime service amount status',
      populate: { path: 'centerId', select: 'name city area' }
    })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean()

  const formattedPayments = payments.map((item) => ({
    id: String(item._id),
    transactionId: item.transactionId,
    invoiceNumber: item.invoiceNumber,
    amount: item.amount,
    currency: item.currency || 'INR',
    paymentMethod: item.paymentMethod,
    status: item.status,
    description: item.description,
    paidAt: item.paidAt || item.createdAt,
    payerName: item.payerName || req.user.name,
    payerEmail: item.payerEmail || req.user.email,
    paymentDetails: item.paymentDetails || {},
    booking: item.bookingId ? {
      id: String(item.bookingId._id),
      plan: item.bookingId.plan,
      startDate: item.bookingId.startDate,
      endDate: item.bookingId.endDate,
      service: item.bookingId.service,
      status: item.bookingId.status,
      centerName: item.bookingId.centerId?.name || '',
      centerLocation: item.bookingId.centerId ? `${item.bookingId.centerId.area ? item.bookingId.centerId.area + ', ' : ''}${item.bookingId.centerId.city || ''}` : '',
    } : null,
  }))

  const totalPaid = formattedPayments.reduce((sum, p) => p.status === 'completed' ? sum + p.amount : sum, 0)

  res.json({
    payments: formattedPayments,
    summary: {
      totalPaid,
      count: formattedPayments.length,
      completedCount: formattedPayments.filter((p) => p.status === 'completed').length,
    },
    demo: false,
  })
}))

router.post('/parent/payments', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const rawAmount = Number(req.body?.amount)
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    throw new HttpError(400, 'Valid payment amount is required.')
  }
  const amount = Math.round(rawAmount)

  const paymentMethod = req.body?.paymentMethod
  if (!['card', 'upi', 'netbanking'].includes(paymentMethod)) {
    throw new HttpError(400, 'Payment method must be card, upi, or netbanking.')
  }

  let booking = null
  let centerId = null
  let defaultDescription = 'Childcare Care Advance Payment'

  if (req.body?.bookingId) {
    const bookingId = objectId(req.body.bookingId, 'Booking ID')
    booking = await Booking.findOne({ _id: bookingId, parentId: req.user.id }).populate('centerId', 'name')
    if (!booking) throw new HttpError(404, 'Booking not found for this account.')
    if (booking.paymentStatus === 'paid') {
      throw new HttpError(409, 'This booking has already been paid for.')
    }
    centerId = booking.centerId?._id || booking.centerId
    defaultDescription = `Payment for ${booking.plan} care at ${booking.centerId?.name || 'Childcare Center'}`
  }

  const description = req.body?.description ? text(req.body.description, 'Description', 250) : defaultDescription
  const txnSuffix = randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()
  const transactionId = `PAY-${Date.now().toString(36).toUpperCase()}-${txnSuffix}`
  const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`

  const paymentDetails = {}
  if (paymentMethod === 'card') {
    paymentDetails.last4 = typeof req.body?.last4 === 'string' && req.body.last4.length === 4 ? req.body.last4 : '4242'
    paymentDetails.cardBrand = typeof req.body?.cardBrand === 'string' ? req.body.cardBrand.slice(0, 20) : 'Visa'
  } else if (paymentMethod === 'upi') {
    paymentDetails.upiId = typeof req.body?.upiId === 'string' ? text(req.body.upiId, 'UPI ID', 60) : 'user@upi'
  } else if (paymentMethod === 'netbanking') {
    paymentDetails.bankName = typeof req.body?.bankName === 'string' ? text(req.body.bankName, 'Bank Name', 60) : 'HDFC Bank'
  }

  const payment = new Payment({
    parentId: req.user.id,
    bookingId: booking ? booking._id : null,
    centerId,
    amount,
    currency: 'INR',
    paymentMethod,
    status: 'completed',
    transactionId,
    invoiceNumber,
    description,
    payerName: req.user.name,
    payerEmail: req.user.email,
    paymentDetails,
    paidAt: new Date(),
  })

  await payment.save()

  if (booking) {
    booking.paymentStatus = 'paid'
    booking.paymentId = payment._id
    await booking.save()
  }

  res.status(201).json({
    payment: {
      id: String(payment._id),
      transactionId: payment.transactionId,
      invoiceNumber: payment.invoiceNumber,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      description: payment.description,
      paidAt: payment.paidAt,
      paymentDetails: payment.paymentDetails,
    },
    message: 'Payment completed successfully.',
    demo: false,
  })
}))

router.post('/parent/bookings/:bookingId/pay', requireRole('parent'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const bookingId = objectId(req.params.bookingId, 'Booking ID')
  const booking = await Booking.findOne({ _id: bookingId, parentId: req.user.id }).populate('centerId', 'name')
  if (!booking) throw new HttpError(404, 'Booking not found.')
  if (booking.paymentStatus === 'paid') throw new HttpError(409, 'This booking has already been paid.')

  const paymentMethod = ['card', 'upi', 'netbanking'].includes(req.body?.paymentMethod) ? req.body.paymentMethod : 'upi'
  const txnSuffix = randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()
  const transactionId = `PAY-${Date.now().toString(36).toUpperCase()}-${txnSuffix}`
  const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`

  const payment = new Payment({
    parentId: req.user.id,
    bookingId: booking._id,
    centerId: booking.centerId?._id || booking.centerId,
    amount: booking.amount,
    currency: 'INR',
    paymentMethod,
    status: 'completed',
    transactionId,
    invoiceNumber,
    description: `Care booking at ${booking.centerId?.name || 'Childcare Center'} (${booking.plan} plan)`,
    payerName: req.user.name,
    payerEmail: req.user.email,
    paymentDetails: {
      last4: req.body?.last4 || '4242',
      cardBrand: req.body?.cardBrand || 'Visa',
      upiId: req.body?.upiId || 'verified@okhdfcbank',
      bankName: req.body?.bankName || '',
    },
    paidAt: new Date(),
  })

  await payment.save()
  booking.paymentStatus = 'paid'
  booking.paymentId = payment._id
  await booking.save()

  res.status(201).json({
    payment: {
      id: String(payment._id),
      transactionId: payment.transactionId,
      invoiceNumber: payment.invoiceNumber,
      amount: payment.amount,
      status: payment.status,
    },
    bookingId: String(booking._id),
    paymentStatus: 'paid',
    message: 'Payment successful.',
    demo: false,
  })
}))

router.get('/parent/payments/:paymentId/invoice', requireRole('parent'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const paymentId = objectId(req.params.paymentId, 'Payment ID')
  const payment = await Payment.findOne({ _id: paymentId, parentId: req.user.id })
    .populate({
      path: 'bookingId',
      populate: { path: 'centerId', select: 'name address city pinCode' }
    })
    .lean()

  if (!payment) throw new HttpError(404, 'Invoice not found.')

  const centerInfo = payment.bookingId?.centerId || null

  res.json({
    invoice: {
      invoiceNumber: payment.invoiceNumber,
      transactionId: payment.transactionId,
      date: payment.paidAt || payment.createdAt,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      paymentMethod: payment.paymentMethod,
      description: payment.description,
      customer: {
        name: payment.payerName || req.user.name,
        email: payment.payerEmail || req.user.email,
        phone: req.user.phone || '',
      },
      provider: {
        centerName: centerInfo?.name || 'Little Steps Childcare Network',
        address: centerInfo ? `${centerInfo.address || ''}, ${centerInfo.city || ''} ${centerInfo.pinCode || ''}` : 'Verified Partner Network',
        gstin: '27AAACL1234F1Z8',
      },
      items: [
        {
          description: payment.description,
          rate: payment.amount,
          qty: 1,
          total: payment.amount,
        }
      ],
      subtotal: payment.amount,
      tax: 0,
      total: payment.amount,
    },
    demo: false,
  })
}))

router.get('/provider/profile', requireRole('provider'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const provider = await ProviderProfile.findOne({ userId: req.user.id }).select('centerName status feedback documents').lean()
  if (!provider) throw new HttpError(404, 'Provider profile not found.')
  res.json({
    provider: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      centerName: provider.centerName,
      status: provider.status,
      feedback: provider.feedback,
      documents: provider.documents.map((document) => ({ id: document.id, kind: document.kind, originalName: document.originalName, mimeType: document.mimeType, size: document.size, uploadedAt: document.uploadedAt })),
    },
    demo: false,
  })
}))

function caregiverInput(body) {
  const experience = Number(body?.experience)
  if (!Number.isInteger(experience) || experience < 0 || experience > 50) throw new HttpError(400, 'Experience must be a whole number from 0 to 50.')
  return {
    name: text(body?.name, 'Caregiver name', 70),
    role: text(body?.role, 'Caregiver role', 70),
    qualification: text(body?.qualification, 'Qualification', 120),
    experience,
  }
}

function caregiverView(caregiver) {
  return { id: String(caregiver._id), name: caregiver.name, role: caregiver.role, qualification: caregiver.qualification, experience: caregiver.experience, enabled: caregiver.enabled, verification: caregiver.status, status: caregiver.status, identityVerified: caregiver.identityVerified, qualificationVerified: caregiver.qualificationVerified, backgroundCheck: caregiver.backgroundCheck }
}

router.get('/provider/caregivers', requireRole('provider'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const caregivers = await Caregiver.find({ providerId: req.user.id }).sort({ createdAt: -1 }).lean()
  res.json({ caregivers: caregivers.map(caregiverView), demo: false })
}))

router.post('/provider/caregivers', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const caregiver = await Caregiver.create({ providerId: req.user.id, ...caregiverInput(req.body) })
  res.status(201).json({ caregiver: caregiverView(caregiver), demo: false })
}))

router.patch('/provider/caregivers/:caregiverId', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const caregiverId = objectId(req.params.caregiverId, 'Caregiver ID')
  const changes = caregiverInput(req.body)
  const caregiver = await Caregiver.findOneAndUpdate({ _id: caregiverId, providerId: req.user.id }, { $set: { ...changes, status: 'pending', identityVerified: false, qualificationVerified: false, backgroundCheck: 'pending' } }, { returnDocument: 'after', runValidators: true })
  if (!caregiver) throw new HttpError(404, 'Caregiver not found.')
  res.json({ caregiver: caregiverView(caregiver), demo: false })
}))

router.patch('/provider/caregivers/:caregiverId/enabled', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const caregiverId = objectId(req.params.caregiverId, 'Caregiver ID')
  if (typeof req.body?.enabled !== 'boolean') throw new HttpError(400, 'Enabled must be true or false.')
  const caregiver = await Caregiver.findOneAndUpdate({ _id: caregiverId, providerId: req.user.id }, { $set: { enabled: req.body.enabled } }, { returnDocument: 'after', runValidators: true })
  if (!caregiver) throw new HttpError(404, 'Caregiver not found.')
  res.json({ caregiver: caregiverView(caregiver), demo: false })
}))

router.patch('/provider/profile', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const updates = {}
  const centerName = req.body?.centerName === undefined ? undefined : text(req.body.centerName, 'Center name', 120)
  if (req.body?.name !== undefined) updates.name = text(req.body.name, 'Name', 100)
  if (req.body?.phone !== undefined) {
    updates.phone = text(req.body.phone, 'Phone number', 20)
    if (!/^\+?[0-9 ()-]{8,20}$/.test(updates.phone)) throw new HttpError(400, 'Enter a valid phone number.')
  }
  if (req.body?.email !== undefined) {
    updates.email = text(req.body.email, 'Email', 254).toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) throw new HttpError(400, 'Enter a valid email address.')
  }
  if (!Object.keys(updates).length && centerName === undefined) throw new HttpError(400, 'Provide at least one provider profile field to update.')
  try {
    const [user, provider] = await Promise.all([
      Object.keys(updates).length
        ? User.findOneAndUpdate({ _id: req.user.id, role: 'provider' }, { $set: updates }, { returnDocument: 'after', runValidators: true }).select('name email phone').lean()
        : User.findById(req.user.id).select('name email phone').lean(),
      centerName !== undefined
        ? ProviderProfile.findOneAndUpdate(
          { userId: req.user.id },
          { $set: { centerName, status: 'pending', feedback: 'Provider details updated; verification review is required.' } },
          { returnDocument: 'after', runValidators: true },
        ).select('centerName status feedback').lean()
        : ProviderProfile.findOne({ userId: req.user.id }).select('centerName status feedback').lean(),
    ])
    if (!user) throw new HttpError(404, 'Provider account not found.')
    if (!provider) throw new HttpError(404, 'Provider profile not found.')
    Object.assign(req.user, user)
    req.user.provider = { centerName: provider.centerName, status: provider.status, feedback: provider.feedback }
    res.json({ profile: { id: req.user.id, name: user.name, email: user.email, phone: user.phone, provider: req.user.provider }, demo: false })
  } catch (error) {
    if (error?.code === 11000) throw new HttpError(409, 'An account with this email already exists.')
    throw error
  }
}))

router.get('/provider/centers', requireRole('provider'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const centers = await Center.find({ providerId: req.user.id }).sort({ createdAt: -1 }).lean()
  res.json({ centers: centers.map(toPublicCenter), demo: false })
}))

router.post('/provider/centers', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const input = centerInput(req.body)
  const provider = await ProviderProfile.findOne({ userId: req.user.id })
  if (!provider) throw new HttpError(404, 'Provider profile not found.')
  const center = await Center.create({ ...input, providerId: req.user.id, status: 'pending' })
  res.status(201).json({ center: toPublicCenter(center), message: 'Center submitted for admin review. It cannot receive bookings until both provider and center verification are approved.', demo: false })
}))

router.patch('/provider/centers/:centerId', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const centerId = objectId(req.params.centerId, 'Center ID')
  const current = await Center.findOne({ _id: centerId, providerId: req.user.id })
  if (!current) throw new HttpError(404, 'Center not found.')
  const input = centerInput(req.body, current.toObject())
  Object.assign(current, input)
  current.status = 'pending'
  current.feedback = ''
  await current.save()
  res.json({ center: toPublicCenter(current), demo: false })
}))

async function saveProviderCctv(req, res) {
  await connectMongoose()
  const requestedCenterId = req.params.centerId || req.body?.centerId
  const center = requestedCenterId
    ? await Center.findOne({ _id: objectId(requestedCenterId, 'Center ID'), providerId: req.user.id })
    : await Center.findOne({ providerId: req.user.id }).sort({ createdAt: -1 })
  if (!center) throw new HttpError(404, 'Create a childcare centre profile before configuring CCTV details.')

  const input = validateCctvInput(req.body)
  let record = await Cctv.findOne({ centerId: center._id, providerId: req.user.id })
  const isUpdate = Boolean(record)
  const historyEntry = {
    id: randomUUID(),
    action: isUpdate ? 'updated' : 'submitted',
    status: 'pending',
    remarks: isUpdate
      ? 'CCTV details updated by provider and queued for admin re-verification.'
      : 'CCTV details submitted by provider for admin verification.',
    actorRole: 'provider',
    actorLabel: req.user.name,
    createdAt: new Date(),
  }

  if (!record) {
    record = new Cctv({
      centerId: center._id,
      providerId: req.user.id,
      ...input,
      verificationStatus: 'pending',
      verificationRemarks: '',
      verifiedAt: null,
      verifiedBy: '',
      verificationHistory: [historyEntry],
    })
  } else {
    Object.assign(record, input)
    record.verificationStatus = 'pending'
    record.verificationRemarks = ''
    record.verifiedAt = null
    record.verifiedBy = ''
    record.verificationHistory.unshift(historyEntry)
    record.verificationHistory = record.verificationHistory.slice(0, 50)
  }

  await record.save()
  res.status(isUpdate ? 200 : 201).json({
    cctv: toProviderCctv(record, center),
    message: 'CCTV details saved and submitted for admin verification.',
    demo: false,
  })
}

router.get('/provider/cctv', requireRole('provider'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const centers = await Center.find({ providerId: req.user.id }).sort({ createdAt: -1 }).lean()
  const records = centers.length
    ? await Cctv.find({ providerId: req.user.id, centerId: { $in: centers.map((item) => item._id) } }).lean()
    : []
  const byCenterId = new Map(records.map((item) => [String(item.centerId), item]))
  const requestedCenterId = typeof req.query.centerId === 'string' ? req.query.centerId.trim() : ''
  const selectedCenter = requestedCenterId
    ? centers.find((item) => String(item._id) === requestedCenterId) || null
    : centers[0] || null
  const primaryRecord = selectedCenter ? toProviderCctv(byCenterId.get(String(selectedCenter._id)) || null, selectedCenter) : null

  res.json({
    cctv: primaryRecord,
    records: centers.map((center) => toProviderCctv(byCenterId.get(String(center._id)) || null, center)),
    centers: centers.map((center) => ({ id: String(center._id), name: center.name, city: center.city, status: center.status })),
    recommendedCoverageAreas: RECOMMENDED_COVERAGE_AREAS,
    liveMonitoringStatus: LIVE_STREAMING_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
    demo: false,
  })
}))

router.post('/provider/cctv', requireRole('provider'), requireSameOrigin, asyncRoute(saveProviderCctv))
router.put('/provider/cctv', requireRole('provider'), requireSameOrigin, asyncRoute(saveProviderCctv))
router.put('/provider/centers/:centerId/cctv', requireRole('provider'), requireSameOrigin, asyncRoute(saveProviderCctv))

router.post('/provider/documents', requireRole('provider'), requireSameOrigin, uploader.single('file'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const file = req.file
  checkUploadSignature(file)
  const kind = text(req.body?.kind, 'Document type', 40)
  if (!documentKinds.has(kind)) throw new HttpError(400, 'Choose a supported document type.')
  const document = {
    id: randomUUID(),
    filename: `${randomUUID()}.${file.mimetype === 'application/pdf' ? 'pdf' : file.mimetype === 'image/png' ? 'png' : 'jpg'}`,
    originalName: safeOriginalName(file.originalname),
    mimeType: file.mimetype,
    size: file.size,
    uploadedAt: new Date(),
  }
  const profile = await ProviderProfile.findOne({ userId: req.user.id })
  if (!profile) throw new HttpError(404, 'Provider profile not found.')
  await mkdir(uploadDirectory, { recursive: true, mode: 0o700 })
  const filePath = resolve(uploadDirectory, document.filename)
  try {
    await writeFile(filePath, file.buffer, { flag: 'wx', mode: 0o600 })
    profile.documents.push({ ...document, kind })
    profile.status = 'pending'
    profile.feedback = 'New documents submitted; verification review is required.'
    await profile.save()
  } catch (error) {
    await unlink(filePath).catch(() => {})
    throw error
  }
  res.status(201).json({
    document: { id: document.id, originalName: document.originalName, kind, mimeType: document.mimeType, size: document.size, uploadedAt: document.uploadedAt },
    message: 'Document stored privately and submitted for verification.',
    demo: false,
  })
}))

router.get('/provider/bookings', requireRole('provider'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const bookings = await Booking.find({ providerId: req.user.id }).populate('parentId', 'name').populate('centerId', 'name city').populate('childId', 'name').sort({ createdAt: -1 }).limit(200).lean()
  res.json({ bookings: bookings.map((item) => ({ id: String(item._id), centerId: item.centerId ? String(item.centerId._id) : '', parent: item.parentId?.name || 'Parent', child: item.childId?.name || 'Removed child', center: item.centerId?.name || '', city: item.centerId?.city || '', plan: item.plan, startDate: item.startDate, endDate: item.endDate, startTime: item.startTime, endTime: item.endTime, service: item.service, amount: item.amount, status: item.status })), demo: false })
}))

router.patch('/provider/bookings/:bookingId/status', requireRole('provider'), requireSameOrigin, asyncRoute(async (req, res) => {
  await connectMongoose()
  const bookingId = objectId(req.params.bookingId, 'Booking ID')
  const status = req.body?.status
  if (!['confirmed', 'rejected'].includes(status)) throw new HttpError(400, 'A provider can confirm or reject a pending booking.')
  const booking = await Booking.findOneAndUpdate({ _id: bookingId, providerId: req.user.id, status: 'pending' }, { $set: { status } }, { returnDocument: 'after' })
  if (!booking) throw new HttpError(404, 'Pending booking not found for this provider.')
  if (status === 'rejected') await releaseBookingSlots(booking)
  await Notification.create({ userId: booking.parentId, title: `Booking ${status}`, message: `Your childcare booking request was ${status} by the provider.`, type: 'booking' })
  res.json({ bookingId: String(booking._id), status: booking.status, demo: false })
}))

router.get('/provider/documents/:documentId', requireRole('provider'), asyncRoute(async (req, res) => {
  await connectMongoose()
  const profile = await ProviderProfile.findOne({ userId: req.user.id })
  const document = profile?.documents.find((item) => item.id === req.params.documentId)
  if (!document) throw new HttpError(404, 'Document not found.')
  const filePath = resolve(uploadDirectory, document.filename)
  if (!filePath.startsWith(`${uploadDirectory}\\`) && !filePath.startsWith(`${uploadDirectory}/`)) throw new HttpError(400, 'Invalid document path.')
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

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON.' })
  if (error?.name === 'ValidationError') return res.status(400).json({ error: 'One or more fields are invalid.' })
  if (error?.name === 'CastError') return res.status(400).json({ error: 'A supplied identifier or field is invalid.' })
  if (error?.code === 11000) return res.status(409).json({ error: 'The requested record already exists.' })
  if (error instanceof multer.MulterError) return res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Documents must be 5 MB or smaller.' : 'The uploaded document could not be accepted.' })
  process.stderr.write(`Role API internal error (${error?.name || 'Error'}).\n`)
  res.status(500).json({ error: 'An unexpected API error occurred.' })
})

export default api
