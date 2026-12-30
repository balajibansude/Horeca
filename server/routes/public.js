import express from 'express'
import { createRateLimiter } from '../auth.js'
import { HttpError, validateEnquiry } from '../validation.js'
import { categoryRow, contentObject, industryRow, productRow } from '../serializers.js'

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`

// A product is public only when it and its category are visible.
const PUBLIC_PRODUCT_WHERE = `
  p.visible = 1 AND (p.category_id IS NULL OR c.visible = 1)
`

export function publicRouter(db, { enquiryLimit = 10 } = {}) {
  const router = express.Router()
  const enquiryLimiter = createRateLimiter({
    max: enquiryLimit,
    windowMs: 60 * 60 * 1000,
    message: 'Too many enquiries from this network. Please try again later or call us directly.',
  })

  router.get('/content', (req, res) => {
    const rows = db.prepare('SELECT key, value FROM site_content').all()
    res.set('Cache-Control', 'no-cache').json(contentObject(rows))
  })

  router.get('/categories', (req, res) => {
    const rows = db
      .prepare('SELECT * FROM categories WHERE visible = 1 ORDER BY sort_order, id')
      .all()
    res.json(rows.map(categoryRow))
  })

  router.get('/industries', (req, res) => {
    const rows = db.prepare('SELECT * FROM industries WHERE visible = 1 ORDER BY sort_order, id').all()
    res.json(rows.map(industryRow))
  })

  router.get('/products', (req, res) => {
    const clauses = [PUBLIC_PRODUCT_WHERE]
    const params = []
    if (req.query.category) {
      clauses.push('c.slug = ?')
      params.push(String(req.query.category).slice(0, 80))
    }
    if (req.query.q) {
      const term = `%${String(req.query.q).slice(0, 100).toLowerCase()}%`
      clauses.push('(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.size_capacity) LIKE ?)')
      params.push(term, term, term)
    }
    const rows = db
      .prepare(`${PRODUCT_SELECT} WHERE ${clauses.join(' AND ')} ORDER BY p.sort_order, p.id`)
      .all(...params)
    res.json(rows.map(productRow))
  })

  router.get('/products/:id', (req, res) => {
    const id = Number(req.params.id)
    const row = Number.isInteger(id)
      ? db.prepare(`${PRODUCT_SELECT} WHERE p.id = ? AND ${PUBLIC_PRODUCT_WHERE}`).get(id)
      : null
    if (!row) return res.status(404).json({ error: 'Product not found.' })
    res.json(productRow(row))
  })

  router.post('/enquiries', enquiryLimiter, (req, res) => {
    const data = validateEnquiry(req.body)
    let productName = ''
    let productId = null
    if (data.productId) {
      const product = db
        .prepare(`SELECT p.id, p.name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND ${PUBLIC_PRODUCT_WHERE}`)
        .get(data.productId)
      if (!product) throw new HttpError(400, 'The selected product is no longer available.', { productId: 'Product not found.' })
      productId = product.id
      productName = product.name
    }
    const now = new Date().toISOString()
    const result = db
      .prepare(
        `INSERT INTO enquiries (full_name, company, phone, email, interest, product_id, product_name, message, source, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      )
      .run(
        data.fullName,
        data.company,
        data.phone,
        data.email,
        data.interest || productName,
        productId,
        productName,
        data.message,
        data.source,
        now,
        now,
      )
    const saved = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(Number(result.lastInsertRowid))
    res.status(201).json({ ok: true, enquiry: { id: saved.id, createdAt: saved.created_at } })
  })

  return router
}

