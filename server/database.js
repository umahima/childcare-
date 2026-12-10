import { MongoClient } from 'mongodb'
import { HttpError } from './httpError.js'

let clientPromise
let indexesPromise

export async function getDatabase() {
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) {
    throw new HttpError(503, 'Admin service is not configured. Set MONGODB_URI in the local environment.')
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
    clientPromise = client.connect().catch((error) => {
      clientPromise = undefined
      throw new HttpError(503, `Admin database is unavailable (${error.name}).`)
    })
  }

  const client = await clientPromise
  const database = client.db(process.env.MONGODB_DB_NAME?.trim() || 'little_steps')
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      database.collection('admin_users').createIndex({ email: 1 }, { unique: true }),
      database.collection('admin_sessions').createIndex({ tokenHash: 1 }, { unique: true }),
      database.collection('admin_sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((error) => {
      indexesPromise = undefined
      throw new HttpError(503, `Admin database indexes are unavailable (${error.name}).`)
    })
  }
  await indexesPromise
  return database
}

export async function closeDatabase() {
  if (!clientPromise) return
  const client = await clientPromise
  await client.close()
  clientPromise = undefined
  indexesPromise = undefined
}
