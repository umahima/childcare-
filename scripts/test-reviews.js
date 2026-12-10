import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { getDatabase, closeDatabase } from '../server/database.js'
import { connectMongoose, closeMongoose } from '../server/mongooseDatabase.js'
import { hashAdminPassword } from '../server/security.js'
import { hashPassword } from '../server/roleAuth.js'
import User from '../server/models/User.js'
import ProviderProfile from '../server/models/ProviderProfile.js'
import Center from '../server/models/Center.js'
import ChildProfile from '../server/models/ChildProfile.js'
import Booking from '../server/models/Booking.js'
import Review from '../server/models/Review.js'

const tag = `review-test-${randomUUID()}`
const password = 'Test-password-123!'
const origin = 'http://127.0.0.1:3001'
const request = async (path, options = {}) => {
  const response = await fetch(`${origin}${path}`, { ...options, headers: { Origin: origin, 'Content-Type': 'application/json', ...(options.headers || {}) } })
  const body = response.status === 204 ? null : await response.json()
  return { response, body, cookie: response.headers.get('set-cookie')?.split(';')[0] || '' }
}

async function main() {
  await connectMongoose()
  const database = await getDatabase()
  const hash = await hashPassword(password)
  const parent = await User.create({ name: `${tag} parent`, email: `${tag}-parent@example.test`, phone: '+919999999991', passwordHash: hash, role: 'parent' })
  const provider = await User.create({ name: `${tag} provider`, email: `${tag}-provider@example.test`, phone: '+919999999992', passwordHash: hash, role: 'provider' })
  await ProviderProfile.create({ userId: provider._id, centerName: `${tag} center`, status: 'approved' })
  const center = await Center.create({ providerId: provider._id, name: `${tag} center`, description: 'Test center', address: '1 Test Road', city: 'Test City', pinCode: '100001', serviceTypes: ['Day Care'], ageGroups: ['Toddler'], hours247: true, capacity: 10, hourlyPrice: 100, dailyPrice: 500, monthlyPrice: 5000, availability: Array.from({ length: 7 }, (_, dayOfWeek) => ({ dayOfWeek, active: true, startTime: '00:00', endTime: '24:00' })), status: 'approved' })
  const child = await ChildProfile.create({ parentId: parent._id, name: 'Test child', dateOfBirth: '2022-01-01' })
  const booking = await Booking.create({ parentId: parent._id, childId: child._id, centerId: center._id, providerId: provider._id, plan: 'daily', startDate: '2026-01-01', endDate: '2026-01-01', startTime: '09:00', endTime: '17:00', service: 'Day Care', amount: 500, status: 'completed' })
  const adminEmail = `${tag}-admin@example.test`
  const adminPassword = await hashAdminPassword(password)
  await database.collection('admin_users').insertOne({ email: adminEmail, passwordSalt: adminPassword.salt, passwordHash: adminPassword.hash, role: 'admin', disabled: false, createdAt: new Date() })

  const parentLogin = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: parent.email, password }) })
  assert.equal(parentLogin.response.status, 200); assert.ok(parentLogin.cookie)
  const providerLogin = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: provider.email, password }) })
  assert.equal(providerLogin.response.status, 200)
  const providerReview = await request('/api/parent/reviews', { method: 'POST', headers: { Cookie: providerLogin.cookie }, body: JSON.stringify({ bookingId: String(booking._id), rating: 5, comment: 'No access' }) })
  assert.equal(providerReview.response.status, 403)
  const invalid = await request('/api/parent/reviews', { method: 'POST', headers: { Cookie: parentLogin.cookie }, body: JSON.stringify({ bookingId: String(booking._id), rating: 6, comment: 'Invalid rating' }) })
  assert.equal(invalid.response.status, 400)
  const created = await request('/api/parent/reviews', { method: 'POST', headers: { Cookie: parentLogin.cookie }, body: JSON.stringify({ bookingId: String(booking._id), rating: 5, comment: 'Excellent care and communication.' }) })
  assert.equal(created.response.status, 201); assert.equal(created.body.review.status, 'pending')
  const stored = await Review.findById(created.body.review.id).lean(); assert.equal(stored.status, 'pending')
  const duplicate = await request('/api/parent/reviews', { method: 'POST', headers: { Cookie: parentLogin.cookie }, body: JSON.stringify({ bookingId: String(booking._id), rating: 4, comment: 'Duplicate attempt' }) })
  assert.equal(duplicate.response.status, 409)
  const publicBefore = await request(`/api/centers/${center._id}`); assert.equal(publicBefore.response.status, 200); assert.equal(publicBefore.body.center.reviewSummary.count, 0)
  const adminLogin = await request('/api/admin/auth/login', { method: 'POST', body: JSON.stringify({ email: adminEmail, password }) })
  assert.equal(adminLogin.response.status, 200); assert.ok(adminLogin.cookie)
  const adminRows = await request('/api/admin/records/reviews?status=pending', { headers: { Cookie: adminLogin.cookie } }); assert.equal(adminRows.response.status, 200); assert.ok(adminRows.body.reviews.some((item) => item.id === created.body.review.id))
  const approve = await request(`/api/admin/records/reviews/${created.body.review.id}/status`, { method: 'PATCH', headers: { Cookie: adminLogin.cookie }, body: JSON.stringify({ status: 'approved' }) }); assert.equal(approve.response.status, 200)
  const publicAfter = await request(`/api/centers/${center._id}`); assert.equal(publicAfter.response.status, 200); assert.equal(publicAfter.body.center.reviewSummary.count, 1); assert.equal(publicAfter.body.center.reviews[0].comment, 'Excellent care and communication.')
  process.stdout.write('Review API integration test passed.\n')
  await Promise.all([Review.deleteMany({ bookingId: booking._id }), Booking.deleteOne({ _id: booking._id }), ChildProfile.deleteOne({ _id: child._id }), Center.deleteOne({ _id: center._id }), ProviderProfile.deleteOne({ userId: provider._id }), User.deleteMany({ _id: { $in: [parent._id, provider._id] } }), database.collection('admin_users').deleteOne({ email: adminEmail })])
}

main().catch((error) => { process.stderr.write(`${error.stack}\n`); process.exitCode = 1 }).finally(async () => { await closeMongoose(); await closeDatabase() })
