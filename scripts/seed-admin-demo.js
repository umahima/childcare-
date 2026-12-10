import { getDatabase, closeDatabase } from '../server/database.js'
import { initialAdminDemoState } from '../server/demoData.js'

async function main() {
  const database = await getDatabase()
  const collection = database.collection('admin_demo_state')
  const existing = await collection.findOne({ _id: initialAdminDemoState._id })
  if (existing) {
    throw new Error('Admin demo data already exists. The seed command never overwrites existing data.')
  }
  await collection.insertOne(initialAdminDemoState)
  process.stdout.write('Sample admin records seeded into the separate admin_demo_state collection.\n')
}

main()
  .catch((error) => {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  })
  .finally(() => closeDatabase().catch(() => {
    process.exitCode = 1
  }))
