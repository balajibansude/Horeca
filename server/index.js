import { config } from './config.js'
import { createApp } from './app.js'
import { bootstrapAdmin } from './auth.js'
import { createStore } from './store/index.js'

const store = await createStore(config)
await store.seedIfNeeded()
await bootstrapAdmin(store, { email: config.adminEmail, password: config.adminBootstrapPassword })

const app = createApp({ store, config })
const server = app.listen(config.port, () => {
  const mode = store.kind === 'supabase' ? 'Supabase' : 'SQLite'
  console.log(`[server] HORECA API (${mode}) and site listening on http://localhost:${config.port}`)
})

function shutdown() {
  server.close(() => {
    store.close()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
