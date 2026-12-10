import mongoose from 'mongoose'
import { HttpError } from './httpError.js'

let connectionPromise

export async function connectMongoose() {
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) throw new HttpError(503, 'Database is not configured. Set MONGODB_URI in the server environment.')
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB_NAME?.trim() || 'little_steps',
      serverSelectionTimeoutMS: 5000,
    }).catch((error) => {
      connectionPromise = undefined
      throw new HttpError(503, `MongoDB is unavailable (${error.name}).`)
    })
  }
  await connectionPromise
  return mongoose.connection
}

export async function closeMongoose() {
  if (!connectionPromise) return
  await connectionPromise
  await mongoose.disconnect()
  connectionPromise = undefined
}
