import express from 'express'
import { createRateLimiter } from '../auth.js'
import { HttpError, validateEnquiry } from '../validation.js'
import { categoryRow, contentObject, industryRow, productRow } from '../serializers.js'

export function publicRouter(store, { enquiryLimit = 10 } = {}) {
  const router = express.Router()
  const enquiryLimiter = createRateLimiter({
    max: enquiryLimit,
    windowMs: 60 * 60 * 1000,
    message: 'Too many enquiries from this network. Please try again later or call us directly.',
  })

  router.get('/content', async (req, res) => {
    const rows = await store.listContent()
    res.set('Cache-Control', 'no-cache').json(contentObject(rows))
  })

  router.get('/categories', async (req, res) => {
    const rows = await store.listPublicCategories()
    res.json(rows.map(categoryRow))
  })

  router.get('/industries', async (req, res) => {
    const rows = await store.listPublicIndustries()
    res.json(rows.map(industryRow))
  })

  router.get('/products', async (req, res) => {
    const rows = await store.listPublicProducts({
      category: req.query.category,
      q: req.query.q,
    })
    res.json(rows.map(productRow))
  })

  router.get('/products/:id', async (req, res) => {
    const id = Number(req.params.id)
    const row = Number.isInteger(id) && id > 0 ? await store.getPublicProduct(id) : null
    if (!row) return res.status(404).json({ error: 'Product not found.' })
    res.json(productRow(row))
  })

  router.post('/enquiries', enquiryLimiter, async (req, res) => {
    const data = validateEnquiry(req.body)
    let productName = ''
    let productId = null
    if (data.productId) {
      const product = await store.getPublicProduct(data.productId)
      if (!product) throw new HttpError(400, 'The selected product is no longer available.', { productId: 'Product not found.' })
      productId = product.id
      productName = product.name
    }
    const now = new Date().toISOString()
    const saved = await store.createEnquiry(
      {
        fullName: data.fullName,
        company: data.company,
        phone: data.phone,
        email: data.email,
        interest: data.interest || productName,
        productId,
        productName,
        message: data.message,
        source: data.source,
      },
      now,
    )
    res.status(201).json({ ok: true, enquiry: { id: saved.id, createdAt: saved.created_at } })
  })

  return router
}
