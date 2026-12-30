import express from 'express'
import {
  clearSessionCookie,
  createSession,
  deleteAllSessions,
  deleteSession,
  FailureLimiter,
  getAdmin,
  hashPassword,
  readCookie,
  requireAdmin,
  requireAdminHeader,
  SESSION_COOKIE,
  setSessionCookie,
  verifyAgainstDummy,
  verifyPassword,
} from '../auth.js'
import { HttpError, validateCategory, validateContent, validateEnquiry, validateIndustry, validateLogin, validatePasswordChange, validateProduct, validateStatus } from '../validation.js'
import { categoryRow, contentObject, enquiryRow, industryRow, productRow } from '../serializers.js'
import { publicUploadPath, verifyStoredImage } from '../uploads.js'

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`

function idParam(req) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Not found.')
  return id
}

function uniqueViolation(error, fields) {
  if (String(error?.message).includes('UNIQUE constraint failed')) {
    const field = Object.keys(fields).find((key) => String(error.message).includes(fields[key]))
    throw new HttpError(409, 'That value is already in use.', { [field || 'name']: 'This value is already in use.' })
  }
  throw error
}

export function adminRouter(db, { config, uploader }) {
  const router = express.Router()
  const ipLimiter = new FailureLimiter({ max: 20, windowMs: 15 * 60e3, lockMs: 15 * 60e3 })
  const emailLimiter = new FailureLimiter({ max: 5, windowMs: 15 * 60e3, lockMs: 15 * 60e3 })
  const secureCookie = config.cookieSecure

  router.use(requireAdminHeader)

  // ---- Authentication (public to the admin app; everything after requireAdmin is protected) ----

  router.post('/login', (req, res) => {
    const { email, password } = validateLogin(req.body ?? {})
    const ipKey = `ip:${req.ip}`
    const emailKey = `email:${email}`
    const retry = Math.max(ipLimiter.retryAfterSeconds(ipKey), emailLimiter.retryAfterSeconds(emailKey))
    if (retry > 0) {
      res.setHeader('Retry-After', retry)
      return res.status(429).json({ error: 'Too many failed sign-in attempts. Please wait before trying again.' })
    }

    const admin = getAdmin(db)
    const emailMatches = admin && admin.email === email
    const passwordOk = emailMatches ? verifyPassword(password, admin.password_hash) : verifyAgainstDummy(password)

    if (!emailMatches || !passwordOk) {
      ipLimiter.recordFailure(ipKey)
      emailLimiter.recordFailure(emailKey)
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }

    ipLimiter.reset(ipKey)
    emailLimiter.reset(emailKey)
    const token = createSession(db, config.sessionHours)
    setSessionCookie(res, token, { hours: config.sessionHours, secure: secureCookie })
    res.json({ email: admin.email })
  })

  router.post('/logout', (req, res) => {
    deleteSession(db, readCookie(req, SESSION_COOKIE))
    clearSessionCookie(res, { secure: secureCookie })
    res.json({ ok: true })
  })

  router.use(requireAdmin(db))

  router.get('/me', (req, res) => {
    res.json({ email: getAdmin(db)?.email ?? null })
  })

  router.post('/password', (req, res) => {
    const { current, next } = validatePasswordChange(req.body ?? {})
    const admin = getAdmin(db)
    if (!verifyPassword(current, admin.password_hash)) {
      throw new HttpError(400, 'Current password is incorrect.', { currentPassword: 'Current password is incorrect.' })
    }
    db.prepare('UPDATE admin SET password_hash = ?, updated_at = ? WHERE id = 1').run(hashPassword(next), new Date().toISOString())
    // Every session, including this one, ends so the new password must be used to sign in again.
    deleteAllSessions(db)
    clearSessionCookie(res, { secure: secureCookie })
    res.json({ ok: true })
  })

  // ---- Dashboard overview (counts come straight from the database) ----

  router.get('/stats', (req, res) => {
    const count = (sql, ...params) => db.prepare(sql).get(...params).n
    res.json({
      totalProducts: count('SELECT COUNT(*) AS n FROM products'),
      visibleProducts: count('SELECT COUNT(*) AS n FROM products WHERE visible = 1'),
      totalCategories: count('SELECT COUNT(*) AS n FROM categories'),
      totalIndustries: count('SELECT COUNT(*) AS n FROM industries'),
      totalEnquiries: count('SELECT COUNT(*) AS n FROM enquiries'),
      pendingEnquiries: count("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'pending'"),
      recentEnquiries: db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC, id DESC LIMIT 5').all().map(enquiryRow),
      recentProducts: db.prepare(`${PRODUCT_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT 5`).all().map(productRow),
    })
  })

  // ---- Products ----

  router.get('/products', (req, res) => {
    res.json(db.prepare(`${PRODUCT_SELECT} ORDER BY p.sort_order, p.id`).all().map(productRow))
  })

  function assertCategory(categoryId) {
    if (categoryId == null) return
    const found = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)
    if (!found) throw new HttpError(400, 'Choose a valid category.', { categoryId: 'Choose a valid category.' })
  }

  function productPayload(data) {
    return [
      data.name,
      data.categoryId,
      data.shortDescription,
      data.description,
      JSON.stringify(data.features),
      JSON.stringify(data.specs),
      data.sizeCapacity,
      data.imageUrl,
      data.visible ? 1 : 0,
      data.specsVerified ? 1 : 0,
      data.sortOrder,
    ]
  }

  router.post('/products', (req, res) => {
    const data = validateProduct(req.body ?? {})
    assertCategory(data.categoryId)
    const now = new Date().toISOString()
    const result = db
      .prepare(
        `INSERT INTO products (name, category_id, short_description, description, features, specs, size_capacity, image_url,
           visible, specs_verified, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(...productPayload(data), now, now)
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(Number(result.lastInsertRowid))
    res.status(201).json(productRow(row))
  })

  router.put('/products/:id', (req, res) => {
    const id = idParam(req)
    const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id)
    if (!existing) throw new HttpError(404, 'Product not found.')
    const data = validateProduct(req.body ?? {})
    assertCategory(data.categoryId)
    db.prepare(
      `UPDATE products SET name = ?, category_id = ?, short_description = ?, description = ?, features = ?, specs = ?,
         size_capacity = ?, image_url = ?, visible = ?, specs_verified = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`,
    ).run(...productPayload(data), new Date().toISOString(), id)
    res.json(productRow(db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id)))
  })

  router.delete('/products/:id', (req, res) => {
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(idParam(req))
    if (!result.changes) throw new HttpError(404, 'Product not found.')
    res.json({ ok: true })
  })

  // ---- Categories ----

  router.get('/categories', (req, res) => {
    const rows = db
      .prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
         FROM categories c ORDER BY c.sort_order, c.id`,
      )
      .all()
    res.json(rows.map(categoryRow))
  })

  router.post('/categories', (req, res) => {
    const data = validateCategory(req.body ?? {})
    const now = new Date().toISOString()
    try {
      const result = db
        .prepare(
          `INSERT INTO categories (name, slug, description, image_url, visible, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(data.name, data.slug, data.description, data.imageUrl, data.visible ? 1 : 0, data.sortOrder, now, now)
      res.status(201).json(categoryRow(db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid))))
    } catch (error) {
      uniqueViolation(error, { slug: 'categories.slug' })
    }
  })

  router.put('/categories/:id', (req, res) => {
    const id = idParam(req)
    if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(id)) throw new HttpError(404, 'Category not found.')
    const data = validateCategory(req.body ?? {})
    try {
      db.prepare(
        `UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, visible = ?, sort_order = ?, updated_at = ? WHERE id = ?`,
      ).run(data.name, data.slug, data.description, data.imageUrl, data.visible ? 1 : 0, data.sortOrder, new Date().toISOString(), id)
    } catch (error) {
      uniqueViolation(error, { slug: 'categories.slug' })
    }
    res.json(categoryRow(db.prepare('SELECT * FROM categories WHERE id = ?').get(id)))
  })

  router.delete('/categories/:id', (req, res) => {
    const id = idParam(req)
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM products WHERE category_id = ?').get(id)
    if (n > 0) {
      throw new HttpError(409, `This category has ${n} product(s). Move or delete them before deleting the category.`)
    }
    const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id)
    if (!result.changes) throw new HttpError(404, 'Category not found.')
    res.json({ ok: true })
  })

  // ---- Industries ----

  router.get('/industries', (req, res) => {
    res.json(db.prepare('SELECT * FROM industries ORDER BY sort_order, id').all().map(industryRow))
  })

  function industryPayload(data) {
    return [data.name, data.description, data.icon, JSON.stringify(data.solutions), data.imageUrl, data.visible ? 1 : 0, data.sortOrder]
  }

  router.post('/industries', (req, res) => {
    const data = validateIndustry(req.body ?? {})
    const now = new Date().toISOString()
    const result = db
      .prepare(
        `INSERT INTO industries (name, description, icon, solutions, image_url, visible, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(...industryPayload(data), now, now)
    res.status(201).json(industryRow(db.prepare('SELECT * FROM industries WHERE id = ?').get(Number(result.lastInsertRowid))))
  })

  router.put('/industries/:id', (req, res) => {
    const id = idParam(req)
    if (!db.prepare('SELECT id FROM industries WHERE id = ?').get(id)) throw new HttpError(404, 'Industry not found.')
    const data = validateIndustry(req.body ?? {})
    db.prepare(
      `UPDATE industries SET name = ?, description = ?, icon = ?, solutions = ?, image_url = ?, visible = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`,
    ).run(...industryPayload(data), new Date().toISOString(), id)
    res.json(industryRow(db.prepare('SELECT * FROM industries WHERE id = ?').get(id)))
  })

  router.delete('/industries/:id', (req, res) => {
    const result = db.prepare('DELETE FROM industries WHERE id = ?').run(idParam(req))
    if (!result.changes) throw new HttpError(404, 'Industry not found.')
    res.json({ ok: true })
  })

  // ---- Enquiries ----

  router.get('/enquiries', (req, res) => {
    const clauses = []
    const params = []
    if (['pending', 'contacted', 'completed'].includes(req.query.status)) {
      clauses.push('status = ?')
      params.push(req.query.status)
    }
    if (req.query.q) {
      const term = `%${String(req.query.q).slice(0, 100).toLowerCase()}%`
      clauses.push('(LOWER(full_name) LIKE ? OR LOWER(company) LIKE ? OR phone LIKE ? OR LOWER(product_name) LIKE ?)')
      params.push(term, term, term, term)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db.prepare(`SELECT * FROM enquiries ${where} ORDER BY created_at DESC, id DESC LIMIT 200`).all(...params)
    res.json(rows.map(enquiryRow))
  })

  router.get('/enquiries/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(idParam(req))
    if (!row) throw new HttpError(404, 'Enquiry not found.')
    res.json(enquiryRow(row))
  })

  router.patch('/enquiries/:id', (req, res) => {
    const id = idParam(req)
    const status = validateStatus(req.body ?? {})
    const result = db.prepare('UPDATE enquiries SET status = ?, updated_at = ? WHERE id = ?').run(status, new Date().toISOString(), id)
    if (!result.changes) throw new HttpError(404, 'Enquiry not found.')
    res.json(enquiryRow(db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id)))
  })

  router.delete('/enquiries/:id', (req, res) => {
    const result = db.prepare('DELETE FROM enquiries WHERE id = ?').run(idParam(req))
    if (!result.changes) throw new HttpError(404, 'Enquiry not found.')
    res.json({ ok: true })
  })

  // ---- Website content ----

  router.get('/content', (req, res) => {
    res.json(contentObject(db.prepare('SELECT key, value FROM site_content').all()))
  })

  router.put('/content/:key', (req, res) => {
    const key = String(req.params.key)
    const value = validateContent(key, req.body?.value)
    db.prepare(
      `INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).run(key, JSON.stringify(value), new Date().toISOString())
    res.json({ key, value })
  })

  // ---- Image uploads ----

  router.post('/uploads', (req, res, next) => {
    uploader.single('file')(req, res, (error) => {
      if (error) return next(error)
      if (!req.file) return next(new HttpError(400, 'Choose an image to upload.', { file: 'Choose an image to upload.' }))
      try {
        verifyStoredImage(req.file.path, req.file.mimetype)
      } catch (checkError) {
        return next(checkError)
      }
      res.status(201).json({ url: publicUploadPath(req.file) })
    })
  })

  return router
}

