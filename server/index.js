import express from 'express'
import { resolve } from 'node:path'
import adminApi from './adminApi.js'
import roleApi from './roleApi.js'
import { closeDatabase } from './database.js'
import { closeMongoose } from './mongooseDatabase.js'

const app = express()
const distDirectory = resolve(process.cwd(), 'dist')
app.disable('x-powered-by')
app.use('/api', adminApi)
app.use('/api', roleApi)
app.use(express.static(distDirectory))
app.use((req, res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/')) return next()
  res.sendFile(resolve(distDirectory, 'index.html'), (error) => {
    if (error) next(error)
  })
})
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  process.stderr.write(`Application server error (${error?.name || 'Error'}).\n`)
  res.status(500).send('The application could not complete this request.')
})

const port = Number(process.env.PORT) || 3001
const server = app.listen(port, () => {
  process.stdout.write(`Little Steps server listening on port ${port}.\n`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(async () => {
      try {
        await closeDatabase()
        await closeMongoose()
        process.exit(0)
      } catch {
        process.stderr.write('Unable to close database connections cleanly.\n')
        process.exit(1)
      }
    })
  })
}
