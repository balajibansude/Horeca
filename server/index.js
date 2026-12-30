import { config } from './config.js'
import { createApp } from './app.js'
import { bootstrapAdmin } from './auth.js'
import { openDatabase } from './db.js'
import { seedIfNeeded } from './seeder.js'

const db = openDatabase(config.databasePath)
seedIfNeeded(db)
bootstrapAdmin(db, { email: config.adminEmail, password: config.adminBootstrapPassword })

const app = createApp({ db, config })
const server = app.listen(config.port, () => {
  console.log(`[server] HORECA API and site listening on http://localhost:${config.port}`)
})

function shutdown() {
  server.close(() => {
    db.close()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
