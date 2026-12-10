import { createInterface } from 'node:readline'
import { getDatabase, closeDatabase } from '../server/database.js'
import { hashAdminPassword } from '../server/security.js'

function ask(question) {
  const readline = createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => readline.question(question, (answer) => {
    readline.close()
    resolve(answer.trim())
  }))
}

function askSecret(label) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Run this command in an interactive terminal so the password can be entered without echo.')
  }
  process.stdout.write(label)
  process.stdin.setRawMode(true)
  process.stdin.setEncoding('utf8')
  process.stdin.resume()
  return new Promise((resolve, reject) => {
    let value = ''
    const onData = (key) => {
      if (key === '\u0003') {
        process.stdin.off('data', onData)
        process.stdin.setRawMode(false)
        reject(new Error('Admin setup cancelled.'))
        return
      }
      if (key === '\r' || key === '\n') {
        process.stdin.off('data', onData)
        process.stdin.setRawMode(false)
        process.stdout.write('\n')
        resolve(value)
        return
      }
      if (key === '\u0008' || key === '\u007f') {
        value = value.slice(0, -1)
        return
      }
      if (key >= ' ' && key <= '~' && value.length < 128) value += key
    }
    process.stdin.on('data', onData)
  })
}

async function main() {
  const email = (await ask('Admin email: ')).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error('Enter a valid admin email address.')
  }
  const password = await askSecret('Admin password (12+ characters): ')
  const confirmation = await askSecret('Confirm password: ')
  if (password.length < 12 || password.length > 128) {
    throw new Error('Admin password must be between 12 and 128 characters.')
  }
  if (password !== confirmation) throw new Error('Passwords do not match.')

  const database = await getDatabase()
  const admins = database.collection('admin_users')
  const existing = await admins.findOne({ email })
  if (existing) throw new Error('An admin account with that email already exists.')
  const { salt, hash } = await hashAdminPassword(password)
  await admins.insertOne({
    email,
    passwordSalt: salt,
    passwordHash: hash,
    role: 'admin',
    disabled: false,
    createdAt: new Date(),
  })
  process.stdout.write(`Authorized admin account created for ${email}.\n`)
}

main()
  .catch((error) => {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  })
  .finally(() => closeDatabase().catch(() => {
    process.exitCode = 1
  }))
