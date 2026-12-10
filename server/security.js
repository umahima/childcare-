import { createHash, randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(nodeScrypt)
const PASSWORD_KEY_LENGTH = 64

export async function hashAdminPassword(password) {
  const salt = randomBytes(16)
  const hash = await scrypt(password, salt, PASSWORD_KEY_LENGTH, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  return { salt: salt.toString('hex'), hash: Buffer.from(hash).toString('hex') }
}

export async function verifyAdminPassword(password, saltHex, expectedHashHex) {
  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(expectedHashHex, 'hex')
  if (salt.length !== 16 || expected.length !== PASSWORD_KEY_LENGTH) return false
  const derived = Buffer.from(await scrypt(password, salt, PASSWORD_KEY_LENGTH, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }))
  return timingSafeEqual(derived, expected)
}

export function hashSessionToken(token) {
  return createHash('sha256').update(token).digest('hex')
}
