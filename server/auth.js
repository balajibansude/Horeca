import crypto from 'node:crypto'

export const SESSION_COOKIE = 'horeca_admin'
export const MIN_PASSWORD_LENGTH = 12

const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

// A fixed hash used to keep response timing the same when the email is unknown.
const DUMMY_HASH = `scrypt$${crypto.randomBytes(16).toString('base64')}$${crypto
  .scryptSync('dummy-password', crypto.randomBytes(16), 64, SCRYPT_OPTIONS)
  .toString('base64')}`

export function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, 64, SCRYPT_OPTIONS)
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}

export function verifyPassword(password, stored) {
  const [algorithm, saltB64, hashB64] = String(stored || '').split('$')
  if (algorithm !== 'scrypt' || !saltB64 || !hashB64) {
    crypto.scryptSync(String(password), crypto.randomBytes(16), 64, SCRYPT_OPTIONS)
    return false
  }
  const expected = Buffer.from(hashB64, 'base64')
  const actual = crypto.scryptSync(String(password), Buffer.from(saltB64, 'base64'), expected.length, SCRYPT_OPTIONS)
  return crypto.timingSafeEqual(actual, expected)
}

export function verifyAgainstDummy(password) {
  return verifyPassword(password, DUMMY_HASH)
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')

export function getAdmin(db) {
  return db.prepare('SELECT id, email, password_hash FROM admin WHERE id = 1').get() || null
}

/** Creates the single administrator on first start from environment variables. */
export function bootstrapAdmin(db, { email, password }, log = console) {
  if (getAdmin(db)) return 'exists'
  if (!email || !password) {
    log.warn('[auth] No administrator exists. Set ADMIN_EMAIL and ADMIN_PASSWORD once to create it, then remove ADMIN_PASSWORD.')
    return 'missing'
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`)
  }
  db.prepare('INSERT INTO admin (id, email, password_hash, updated_at) VALUES (1, ?, ?, ?)').run(
    email,
    hashPassword(password),
    new Date().toISOString(),
  )
  log.info(`[auth] Administrator account created for ${email}.`)
  return 'created'
}

export function createSession(db, hours) {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now())
  const token = crypto.randomBytes(32).toString('base64url')
  db.prepare('INSERT INTO sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)').run(
    sha256(token),
    Date.now() + hours * 60 * 60 * 1000,
    new Date().toISOString(),
  )
  return token
}

export function findSession(db, token) {
  if (!token) return null
  const row = db.prepare('SELECT token_hash, expires_at FROM sessions WHERE token_hash = ?').get(sha256(token))
  if (!row || row.expires_at < Date.now()) return null
  return row
}

export function deleteSession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
}

export function deleteAllSessions(db) {
  db.prepare('DELETE FROM sessions').run()
}

export function readCookie(req, name) {
  const header = req.headers.cookie || ''
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim())
      } catch {
        return null
      }
    }
  }
  return null
}

export function setSessionCookie(res, token, { hours, secure }) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${hours * 60 * 60}`,
  ]
  if (secure) parts.push('Secure')
  res.setHeader('Set-Cookie', parts.join('; '))
}

export function clearSessionCookie(res, { secure }) {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0']
  if (secure) parts.push('Secure')
  res.setHeader('Set-Cookie', parts.join('; '))
}

/** Rejects admin requests that do not come from the admin app (CSRF defence in depth). */
export function requireAdminHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (req.get('X-Requested-With') !== 'horeca-admin') {
    return res.status(403).json({ error: 'Request rejected.' })
  }
  next()
}

export function requireAdmin(db) {
  return (req, res, next) => {
    const session = findSession(db, readCookie(req, SESSION_COOKIE))
    if (!session) return res.status(401).json({ error: 'Please sign in to continue.' })
    req.adminToken = readCookie(req, SESSION_COOKIE)
    next()
  }
}

/** Counts failures per key (IP or email). Blocks a key for lockMs after max failures in windowMs. */
export class FailureLimiter {
  constructor({ max, windowMs, lockMs }) {
    this.max = max
    this.windowMs = windowMs
    this.lockMs = lockMs
    this.entries = new Map()
  }

  retryAfterSeconds(key) {
    const entry = this.entries.get(key)
    if (!entry || !entry.blockedUntil) return 0
    const remaining = entry.blockedUntil - Date.now()
    if (remaining <= 0) {
      this.entries.delete(key)
      return 0
    }
    return Math.ceil(remaining / 1000)
  }

  recordFailure(key) {
    const now = Date.now()
    let entry = this.entries.get(key)
    if (!entry || now - entry.windowStart > this.windowMs) {
      entry = { count: 0, windowStart: now, blockedUntil: 0 }
      this.entries.set(key, entry)
    }
    entry.count += 1
    if (entry.count >= this.max) entry.blockedUntil = now + this.lockMs
  }

  reset(key) {
    this.entries.delete(key)
  }
}

/** Simple fixed-window limiter for anonymous submissions. */
export function createRateLimiter({ max, windowMs, message }) {
  const hits = new Map()
  return (req, res, next) => {
    const key = req.ip
    const now = Date.now()
    const entry = hits.get(key) || { count: 0, windowStart: now }
    if (now - entry.windowStart > windowMs) {
      entry.count = 0
      entry.windowStart = now
    }
    entry.count += 1
    hits.set(key, entry)
    if (hits.size > 5000) hits.clear()
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000))
      return res.status(429).json({ error: message })
    }
    next()
  }
}
