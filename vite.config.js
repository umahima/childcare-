import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['MONGODB_URI', 'MONGODB_DB_NAME', 'ADMIN_SESSION_HOURS', 'APP_SESSION_HOURS', 'APP_ORIGIN', 'JWT_SECRET', 'PRIVATE_UPLOAD_DIR']) {
    if (process.env[key] === undefined && env[key] !== undefined) process.env[key] = env[key]
  }
  const [{ default: adminApi }, { default: roleApi }] = await Promise.all([
    import('./server/adminApi.js'),
    import('./server/roleApi.js'),
  ])
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'little-steps-admin-api',
        configureServer(server) {
          server.middlewares.use('/api', adminApi)
          server.middlewares.use('/api', roleApi)
        },
      },
    ],
  }
})
