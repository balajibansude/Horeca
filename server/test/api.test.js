import { test, describe, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createApp } from '../app.js'
import { openDatabase } from '../db.js'
import { seedIfNeeded } from '../seeder.js'
import { bootstrapAdmin } from '../auth.js'
import { createSqliteStore } from '../store/sqliteStore.js'

const EMAIL = 'admin@test.local'
const PASSWORD = 'correct horse battery staple'
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

async function startServer({ enquiryLimit = 1000 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'horeca-test-'))
  const config = {
    databasePath: path.join(dir, 'test.db'),
    uploadDir: path.join(dir, 'uploads'),
    distDir: path.join(dir, 'no-dist'),
    cookieSecure: false,
    sessionHours: 8,
    enquiryLimit,
  }
  const db = openDatabase(config.databasePath)
  const store = createSqliteStore(db)
  seedIfNeeded(db)
  await bootstrapAdmin(store, { email: EMAIL, password: PASSWORD }, { info() {}, warn() {} })
  const app = createApp({ store, config })
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })
  const base = `http://127.0.0.1:${server.address().port}`
  return {
    base,
    db,
    dir,
    async close() {
      await new Promise((resolve) => server.close(resolve))
      db.close()
      fs.rmSync(dir, { recursive: true, force: true })
    },
  }
}

async function call(base, method, url, { body, cookie, admin = true, raw, contentType } = {}) {
  const headers = {}
  if (admin && method !== 'GET') headers['X-Requested-With'] = 'horeca-admin'
  if (cookie) headers.Cookie = cookie
  let payload
  if (raw) {
    payload = raw
    if (contentType) headers['Content-Type'] = contentType
  } else if (body !== undefined) {
    payload = JSON.stringify(body)
    headers['Content-Type'] = 'application/json'
  }
  const res = await fetch(base + url, { method, headers, body: payload })
  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = text
  }
  return { status: res.status, json, headers: res.headers }
}

function sessionCookieFrom(res) {
  const header = res.headers.get('set-cookie') || ''
  return header.split(';')[0]
}

async function login(base, password = PASSWORD) {
  return call(base, 'POST', '/api/admin/login', { body: { email: EMAIL, password } })
}

describe('public site API', () => {
  let s
  before(async () => {
    s = await startServer()
  })
  after(() => s.close())

  test('serves seeded content, categories, industries and products', async () => {
    const content = await call(s.base, 'GET', '/api/content', { admin: false })
    assert.equal(content.status, 200)
    assert.equal(content.json.contact.phone, '8857854105')
    assert.ok(content.json.hero.line1)

    const categories = await call(s.base, 'GET', '/api/categories', { admin: false })
    assert.equal(categories.json.length, 8)
    const industries = await call(s.base, 'GET', '/api/industries', { admin: false })
    assert.equal(industries.json.length, 8)
    const products = await call(s.base, 'GET', '/api/products', { admin: false })
    assert.ok(products.json.length >= 10)
    assert.equal(products.json[0].specsVerified, false, 'seeded products stay unverified until confirmed')
  })

  test('filters products by category and search text', async () => {
    const byCategory = await call(s.base, 'GET', '/api/products?category=air-fresheners', { admin: false })
    assert.ok(byCategory.json.length >= 1)
    assert.ok(byCategory.json.every((p) => p.category.slug === 'air-fresheners'))

    const search = await call(s.base, 'GET', '/api/products?q=scrubber', { admin: false })
    assert.ok(search.json.some((p) => /scrubber/i.test(p.name)))
  })

  test('rejects enquiries with invalid fields and accepts valid ones', async () => {
    const bad = await call(s.base, 'POST', '/api/enquiries', {
      admin: false,
      body: { fullName: 'A', phone: '12', message: 'short', email: 'nope' },
    })
    assert.equal(bad.status, 400)
    assert.ok(bad.json.fields.fullName && bad.json.fields.phone && bad.json.fields.message && bad.json.fields.email)

    const honeypot = await call(s.base, 'POST', '/api/enquiries', {
      admin: false,
      body: { fullName: 'Bot Name', phone: '9876543210', message: 'Buy now buy now buy', website: 'spam' },
    })
    assert.equal(honeypot.status, 400)

    const product = s.db.prepare('SELECT id, name FROM products ORDER BY id LIMIT 1').get()
    const ok = await call(s.base, 'POST', '/api/enquiries', {
      admin: false,
      body: {
        fullName: 'Asha Rao',
        company: 'Sample Hotel',
        phone: '+91 98765 43210',
        email: 'asha@example.com',
        productId: product.id,
        message: 'Please share pricing and minimum order quantity.',
        source: 'product',
      },
    })
    assert.equal(ok.status, 201)
    assert.equal(ok.json.ok, true)
    const saved = s.db.prepare('SELECT * FROM enquiries WHERE id = ?').get(ok.json.enquiry.id)
    assert.equal(saved.product_name, product.name, 'product name is snapshotted from the database')
    assert.equal(saved.status, 'pending')
    assert.equal(saved.phone, '+919876543210')
  })

  test('admin-only routes refuse anonymous access', async () => {
    const res = await call(s.base, 'GET', '/api/admin/products', { admin: false })
    assert.equal(res.status, 401)
    const stats = await call(s.base, 'GET', '/api/admin/stats', { admin: false })
    assert.equal(stats.status, 401)
    const enquiries = await call(s.base, 'GET', '/api/admin/enquiries', { admin: false })
    assert.equal(enquiries.status, 401)
  })

  test('unknown product ids and hidden data return 404', async () => {
    const res = await call(s.base, 'GET', '/api/products/999999', { admin: false })
    assert.equal(res.status, 404)
  })
})

describe('admin authentication and authorisation', () => {
  let s
  before(async () => {
    s = await startServer()
  })
  after(() => s.close())

  test('state-changing admin requests must carry the admin header', async () => {
    const res = await call(s.base, 'POST', '/api/admin/login', {
      admin: false,
      body: { email: EMAIL, password: PASSWORD },
    })
    assert.equal(res.status, 403)
  })

  test('wrong password is rejected with a generic message', async () => {
    const res = await login(s.base, 'wrong password value')
    assert.equal(res.status, 401)
    assert.equal(res.json.error, 'Incorrect email or password.')
  })

  test('unknown email gets the same generic message', async () => {
    const res = await call(s.base, 'POST', '/api/admin/login', { body: { email: 'other@test.local', password: PASSWORD } })
    assert.equal(res.status, 401)
    assert.equal(res.json.error, 'Incorrect email or password.')
  })

  test('valid login sets an HttpOnly, SameSite=Strict session cookie', async () => {
    const res = await login(s.base)
    assert.equal(res.status, 200)
    assert.equal(res.json.email, EMAIL)
    const setCookie = res.headers.get('set-cookie')
    assert.match(setCookie, /horeca_admin=/)
    assert.match(setCookie, /HttpOnly/)
    assert.match(setCookie, /SameSite=Strict/)
  })

  test('session cookie grants access and logout revokes it', async () => {
    const cookie = sessionCookieFrom(await login(s.base))
    const me = await call(s.base, 'GET', '/api/admin/me', { cookie, admin: false })
    assert.equal(me.status, 200)
    const products = await call(s.base, 'GET', '/api/admin/products', { cookie, admin: false })
    assert.equal(products.status, 200)

    const out = await call(s.base, 'POST', '/api/admin/logout', { cookie })
    assert.equal(out.status, 200)
    const after1 = await call(s.base, 'GET', '/api/admin/me', { cookie, admin: false })
    assert.equal(after1.status, 401, 'a logged-out session cannot be reused')
  })

  test('a forged or tampered cookie is rejected', async () => {
    const res = await call(s.base, 'GET', '/api/admin/stats', { cookie: 'horeca_admin=forged-token', admin: false })
    assert.equal(res.status, 401)
  })

  test('password change requires the current password and signs out all sessions', async () => {
    const cookie = sessionCookieFrom(await login(s.base))
    const bad = await call(s.base, 'POST', '/api/admin/password', {
      cookie,
      body: { currentPassword: 'not the password', newPassword: 'another long passphrase' },
    })
    assert.equal(bad.status, 400)
    assert.ok(bad.json.fields.currentPassword)

    const short = await call(s.base, 'POST', '/api/admin/password', {
      cookie,
      body: { currentPassword: PASSWORD, newPassword: 'short' },
    })
    assert.equal(short.status, 400)

    const changed = await call(s.base, 'POST', '/api/admin/password', {
      cookie,
      body: { currentPassword: PASSWORD, newPassword: 'a brand new passphrase' },
    })
    assert.equal(changed.status, 200)
    const revoked = await call(s.base, 'GET', '/api/admin/me', { cookie, admin: false })
    assert.equal(revoked.status, 401)

    const oldLogin = await login(s.base, PASSWORD)
    assert.equal(oldLogin.status, 401)
    const newLogin = await login(s.base, 'a brand new passphrase')
    assert.equal(newLogin.status, 200)
    // Restore the original password for later tests in this suite.
    const cookie2 = sessionCookieFrom(newLogin)
    await call(s.base, 'POST', '/api/admin/password', { cookie: cookie2, body: { currentPassword: 'a brand new passphrase', newPassword: PASSWORD } })
  })

  test('stored password is hashed, never plain text', async () => {
    const row = s.db.prepare('SELECT password_hash FROM admin WHERE id = 1').get()
    assert.match(row.password_hash, /^scrypt\$/)
    assert.ok(!row.password_hash.includes(PASSWORD))
  })
})

describe('login rate limiting', () => {
  let s
  before(async () => {
    s = await startServer()
  })
  after(() => s.close())

  test('locks the account after repeated failures', async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await login(s.base, `wrong attempt number ${i}`)
      assert.equal(res.status, 401)
    }
    const blocked = await login(s.base, PASSWORD)
    assert.equal(blocked.status, 429)
    assert.ok(Number(blocked.headers.get('retry-after')) > 0)
  })
})

describe('admin content management', () => {
  let s
  let cookie
  before(async () => {
    s = await startServer()
    cookie = sessionCookieFrom(await login(s.base))
  })
  after(() => s.close())

  test('product CRUD validates input and reflects on the public site', async () => {
    const invalid = await call(s.base, 'POST', '/api/admin/products', { cookie, body: { name: '' } })
    assert.equal(invalid.status, 400)
    assert.ok(invalid.json.fields.name)

    const created = await call(s.base, 'POST', '/api/admin/products', {
      cookie,
      body: {
        name: 'Test Scrubber Pro',
        shortDescription: 'Test product for automated checks.',
        description: 'Created by the test suite.',
        features: ['Feature one', 'Feature two'],
        specs: [{ label: 'Pad size', value: '17 inch' }],
        sizeCapacity: '[To be confirmed]',
        visible: true,
        specsVerified: true,
        imageUrl: '',
      },
    })
    assert.equal(created.status, 201)
    const id = created.json.id
    assert.deepEqual(created.json.features, ['Feature one', 'Feature two'])
    assert.equal(created.json.specs[0].label, 'Pad size')

    const publicBefore = await call(s.base, 'GET', `/api/products/${id}`, { admin: false })
    assert.equal(publicBefore.status, 200)

    const hidden = await call(s.base, 'PUT', `/api/admin/products/${id}`, {
      cookie,
      body: { ...created.json, name: 'Test Scrubber Pro X', visible: false, categoryId: null },
    })
    assert.equal(hidden.status, 200)
    assert.equal(hidden.json.name, 'Test Scrubber Pro X')

    const publicAfter = await call(s.base, 'GET', `/api/products/${id}`, { admin: false })
    assert.equal(publicAfter.status, 404, 'hidden products are not public')

    const removed = await call(s.base, 'DELETE', `/api/admin/products/${id}`, { cookie })
    assert.equal(removed.status, 200)
    const gone = await call(s.base, 'PUT', `/api/admin/products/${id}`, { cookie, body: { name: 'x' } })
    assert.equal(gone.status, 404)
  })

  test('image URLs must come from the upload or bundled image folders', async () => {
    const res = await call(s.base, 'POST', '/api/admin/products', {
      cookie,
      body: { name: 'Remote image attempt', imageUrl: 'https://example.com/a.jpg' },
    })
    assert.equal(res.status, 400)
    assert.ok(res.json.fields.imageUrl)
  })

  test('category slugs are unique and categories with products cannot be deleted', async () => {
    const dup = await call(s.base, 'POST', '/api/admin/categories', { cookie, body: { name: 'Air Fresheners' } })
    assert.equal(dup.status, 409)
    assert.ok(dup.json.fields.slug)

    const categories = await call(s.base, 'GET', '/api/admin/categories', { cookie })
    const withProducts = categories.json.find((c) => c.productCount > 0)
    const blocked = await call(s.base, 'DELETE', `/api/admin/categories/${withProducts.id}`, { cookie })
    assert.equal(blocked.status, 409)

    const created = await call(s.base, 'POST', '/api/admin/categories', {
      cookie,
      body: { name: 'Test Category', description: 'Temporary', visible: true },
    })
    assert.equal(created.status, 201)
    assert.equal(created.json.slug, 'test-category')
    const deleted = await call(s.base, 'DELETE', `/api/admin/categories/${created.json.id}`, { cookie })
    assert.equal(deleted.status, 200)
  })

  test('hidden categories hide their products from the public catalogue', async () => {
    const categories = await call(s.base, 'GET', '/api/admin/categories', { cookie })
    const cat = categories.json.find((c) => c.slug === 'air-fresheners')
    await call(s.base, 'PUT', `/api/admin/categories/${cat.id}`, {
      cookie,
      body: { name: cat.name, description: cat.description, imageUrl: cat.imageUrl, visible: false, sortOrder: cat.sortOrder },
    })
    const pub = await call(s.base, 'GET', '/api/products?category=air-fresheners', { admin: false })
    assert.equal(pub.json.length, 0)
    await call(s.base, 'PUT', `/api/admin/categories/${cat.id}`, {
      cookie,
      body: { name: cat.name, description: cat.description, imageUrl: cat.imageUrl, visible: true, sortOrder: cat.sortOrder },
    })
  })

  test('industries and website content save and appear publicly', async () => {
    const industry = await call(s.base, 'POST', '/api/admin/industries', {
      cookie,
      body: { name: 'Test Industry', description: 'Desc', icon: 'factory', solutions: ['One'], visible: true },
    })
    assert.equal(industry.status, 201)
    const badIcon = await call(s.base, 'POST', '/api/admin/industries', { cookie, body: { name: 'X', icon: 'rocket' } })
    assert.equal(badIcon.status, 400)

    const content = await call(s.base, 'PUT', '/api/admin/content/hero', {
      cookie,
      body: { value: { line1: 'Edited line', line2: 'Second', line3: 'Third', description: 'Edited description' } },
    })
    assert.equal(content.status, 200)
    const pub = await call(s.base, 'GET', '/api/content', { admin: false })
    assert.equal(pub.json.hero.line1, 'Edited line')

    const unknown = await call(s.base, 'PUT', '/api/admin/content/secrets', { cookie, body: { value: {} } })
    assert.equal(unknown.status, 404)
  })

  test('enquiries can be reviewed, updated and deleted by the admin only', async () => {
    const submitted = await call(s.base, 'POST', '/api/enquiries', {
      admin: false,
      body: { fullName: 'Ravi Kumar', phone: '9988776655', company: 'Test Co', message: 'Need a quote for floor scrubbers.', source: 'contact' },
    })
    assert.equal(submitted.status, 201)
    const id = submitted.json.enquiry.id

    const list = await call(s.base, 'GET', '/api/admin/enquiries?status=pending', { cookie })
    assert.ok(list.json.some((e) => e.id === id))

    const badStatus = await call(s.base, 'PATCH', `/api/admin/enquiries/${id}`, { cookie, body: { status: 'closed' } })
    assert.equal(badStatus.status, 400)

    const contacted = await call(s.base, 'PATCH', `/api/admin/enquiries/${id}`, { cookie, body: { status: 'contacted' } })
    assert.equal(contacted.json.status, 'contacted')

    const detail = await call(s.base, 'GET', `/api/admin/enquiries/${id}`, { cookie })
    assert.equal(detail.json.message, 'Need a quote for floor scrubbers.')

    const removed = await call(s.base, 'DELETE', `/api/admin/enquiries/${id}`, { cookie })
    assert.equal(removed.status, 200)
    const again = await call(s.base, 'GET', `/api/admin/enquiries/${id}`, { cookie })
    assert.equal(again.status, 404)
  })

  test('stats are computed from database rows', async () => {
    const stats = await call(s.base, 'GET', '/api/admin/stats', { cookie })
    const dbProducts = s.db.prepare('SELECT COUNT(*) AS n FROM products').get().n
    const dbEnquiries = s.db.prepare('SELECT COUNT(*) AS n FROM enquiries').get().n
    assert.equal(stats.json.totalProducts, dbProducts)
    assert.equal(stats.json.totalEnquiries, dbEnquiries)
    assert.ok(Array.isArray(stats.json.recentProducts))
    assert.ok(Array.isArray(stats.json.recentEnquiries))
  })

  test('uploads accept real images and reject disguised files', async () => {
    const form = new FormData()
    form.append('file', new Blob([PNG_1PX], { type: 'image/png' }), 'pixel.png')
    const ok = await fetch(`${s.base}/api/admin/uploads`, {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Requested-With': 'horeca-admin' },
      body: form,
    })
    assert.equal(ok.status, 201)
    const { url } = await ok.json()
    assert.match(url, /^\/uploads\/[a-f0-9]+\.png$/)
    const served = await fetch(`${s.base}${url}`)
    assert.equal(served.status, 200)
    assert.equal(served.headers.get('x-content-type-options'), 'nosniff')

    const fake = new FormData()
    fake.append('file', new Blob([Buffer.from('<script>alert(1)</script>')], { type: 'image/png' }), 'evil.png')
    const bad = await fetch(`${s.base}/api/admin/uploads`, {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Requested-With': 'horeca-admin' },
      body: fake,
    })
    assert.equal(bad.status, 400)

    const wrongType = new FormData()
    wrongType.append('file', new Blob(['hello'], { type: 'text/plain' }), 'note.txt')
    const txt = await fetch(`${s.base}/api/admin/uploads`, {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Requested-With': 'horeca-admin' },
      body: wrongType,
    })
    assert.equal(txt.status, 400)
  })

  test('malformed JSON returns a clean 400', async () => {
    const res = await fetch(`${s.base}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"fullName":',
    })
    assert.equal(res.status, 400)
  })
})

describe('enquiry abuse protection', () => {
  test('limits anonymous enquiry submissions per network', async () => {
    const s = await startServer({ enquiryLimit: 2 })
    try {
      const body = { fullName: 'Repeat Sender', phone: '9876500000', message: 'Please call me back about products.' }
      const first = await call(s.base, 'POST', '/api/enquiries', { admin: false, body })
      const second = await call(s.base, 'POST', '/api/enquiries', { admin: false, body })
      const third = await call(s.base, 'POST', '/api/enquiries', { admin: false, body })
      assert.equal(first.status, 201)
      assert.equal(second.status, 201)
      assert.equal(third.status, 429)
    } finally {
      await s.close()
    }
  })
})
