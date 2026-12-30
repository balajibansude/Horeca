// Sets or resets the single administrator account.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_NEW_PASSWORD='long passphrase' npm run admin:set
import { config } from '../config.js'
import { deleteAllSessions, hashPassword, MIN_PASSWORD_LENGTH } from '../auth.js'
import { openDatabase } from '../db.js'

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

const db = openDatabase(config.databasePath)
const now = new Date().toISOString()
db.prepare(
  `INSERT INTO admin (id, email, password_hash, updated_at) VALUES (1, ?, ?, ?)
   ON CONFLICT(id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash, updated_at = excluded.updated_at`,
).run(email, hashPassword(password), now)
deleteAllSessions(db)
db.close()
console.log(`Administrator set to ${email}. All existing sessions were signed out.`)
console.log('Unset ADMIN_NEW_PASSWORD now; it is not stored anywhere.')
