// Sets or resets the single administrator account (works with Supabase or SQLite).
// Usage: ADMIN_EMAIL=you@example.com ADMIN_NEW_PASSWORD='long passphrase' npm run admin:set
import { config } from '../config.js'
import { deleteAllSessions, hashPassword, MIN_PASSWORD_LENGTH } from '../auth.js'
import { createStore } from '../store/index.js'

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const password = process.env.ADMIN_NEW_PASSWORD || ''

if (!email.includes('@')) {
  console.error('Set ADMIN_EMAIL to the administrator email address.')
  process.exit(1)
}
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`Set ADMIN_NEW_PASSWORD to at least ${MIN_PASSWORD_LENGTH} characters.`)
  process.exit(1)
}

const store = await createStore(config)
const now = new Date().toISOString()
await store.upsertAdmin({ email, passwordHash: hashPassword(password), updatedAt: now })
await deleteAllSessions(store)
store.close()
console.log(`Administrator set to ${email} (${store.kind}). All existing sessions were signed out.`)
console.log('Unset ADMIN_NEW_PASSWORD now; it is not stored anywhere.')
