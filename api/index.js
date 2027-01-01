import { config } from '../server/config.js'
import { createApp } from '../server/app.js'
import { bootstrapAdmin } from '../server/auth.js'
import { createStore } from '../server/store/index.js'

let appPromise = null

async function initApp() {
  if (!config.useSupabase) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in Vercel environment variables.')
  }
  const store = await createStore(config)
  await store.seedIfNeeded()
  await bootstrapAdmin(store, {
    email: config.adminEmail,
    password: config.adminBootstrapPassword,
  })
  return createApp({ store, config })
}

export default async function handler(req, res) {
  try {
    if (!appPromise) {
      appPromise = initApp().catch((error) => {
        appPromise = null
        throw error
      })
    }
    const app = await appPromise
    return app(req, res)
  } catch (error) {
    console.error('[api] Initialization error:', error)
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || 'Server initialization failed.' })
    }
  }
}
