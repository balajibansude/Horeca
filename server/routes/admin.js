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
import {
  HttpError,
  validateCategory,
  validateContent,
  validateIndustry,
  validateLogin,
  validatePasswordChange,
  validateProduct,
  validateStatus,
} from '../validation.js'
import { categoryRow, contentObject, enquiryRow, industryRow, productRow } from '../serializers.js'
import { publicUploadPath, uploadToSupabaseStorage, verifyStoredImage } from '../uploads.js'

function idParam(req) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Not found.')
  return id
}

export function adminRouter(store, { config, uploader }) {
  const router = express.Router()
  const ipLimiter = new FailureLimiter({ max: 20, windowMs: 15 * 60e3, lockMs: 15 * 60e3 })
  const emailLimiter = new FailureLimiter({ max: 5, windowMs: 15 * 60e3, lockMs: 15 * 60e3 })
  const secureCookie = config.cookieSecure

  router.use(requireAdminHeader)

  // ---- Authentication (public to the admin app; everything after requireAdmin is protected) ----

  router.post('/login', async (req, res) => {
    const { email, password } = validateLogin(req.body ?? {})
    const ipKey = `ip:${req.ip}`
    const emailKey = `email:${email}`
    const retry = Math.max(ipLimiter.retryAfterSeconds(ipKey), emailLimiter.retryAfterSeconds(emailKey))
    if (retry > 0) {
      res.setHeader('Retry-After', retry)
      return res.status(429).json({ error: 'Too many failed sign-in attempts. Please wait before trying again.' })
    }

    const admin = await getAdmin(store)
    const emailMatches = admin && admin.email === email
    const passwordOk = emailMatches ? verifyPassword(password, admin.password_hash) : verifyAgainstDummy(password)

    if (!emailMatches || !passwordOk) {
      ipLimiter.recordFailure(ipKey)
      emailLimiter.recordFailure(emailKey)
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }

    ipLimiter.reset(ipKey)
    emailLimiter.reset(emailKey)
    const token = await createSession(store, config.sessionHours)
    setSessionCookie(res, token, { hours: config.sessionHours, secure: secureCookie })
    res.json({ email: admin.email })
  })

  router.post('/logout', async (req, res) => {
    await deleteSession(store, readCookie(req, SESSION_COOKIE))
    clearSessionCookie(res, { secure: secureCookie })
    res.json({ ok: true })
  })

  router.use(requireAdmin(store))

  router.get('/me', async (req, res) => {
    res.json({ email: (await getAdmin(store))?.email ?? null })
  })

  router.post('/password', async (req, res) => {
    const { current, next } = validatePasswordChange(req.body ?? {})
    const admin = await getAdmin(store)
    if (!verifyPassword(current, admin.password_hash)) {
      throw new HttpError(400, 'Current password is incorrect.', { currentPassword: 'Current password is incorrect.' })
    }
    await store.updateAdminPassword({ passwordHash: hashPassword(next), updatedAt: new Date().toISOString() })
    // Every session, including this one, ends so the new password must be used to sign in again.
    await deleteAllSessions(store)
    clearSessionCookie(res, { secure: secureCookie })
    res.json({ ok: true })
  })

  // ---- Dashboard overview (counts come straight from the database) ----

  router.get('/stats', async (req, res) => {
    const stats = await store.getStats()
    res.json({
      ...stats,
      recentEnquiries: stats.recentEnquiries.map(enquiryRow),
      recentProducts: stats.recentProducts.map(productRow),
    })
  })

  // ---- Products ----

  router.get('/products', async (req, res) => {
    res.json((await store.listAdminProducts()).map(productRow))
  })

  async function assertCategory(categoryId) {
    if (categoryId == null) return
    const found = await store.getCategory(categoryId)
    if (!found) throw new HttpError(400, 'Choose a valid category.', { categoryId: 'Choose a valid category.' })
  }

  router.post('/products', async (req, res) => {
    const data = validateProduct(req.body ?? {})
    await assertCategory(data.categoryId)
    const row = await store.createProduct(data, new Date().toISOString())
    res.status(201).json(productRow(row))
  })

  router.put('/products/:id', async (req, res) => {
    const id = idParam(req)
    const existing = await store.getAdminProduct(id)
    if (!existing) throw new HttpError(404, 'Product not found.')
    const data = validateProduct(req.body ?? {})
    await assertCategory(data.categoryId)
    const row = await store.updateProduct(id, data, new Date().toISOString())
    res.json(productRow(row))
  })

  router.delete('/products/:id', async (req, res) => {
    const deleted = await store.deleteProduct(idParam(req))
    if (!deleted) throw new HttpError(404, 'Product not found.')
    res.json({ ok: true })
  })

  // ---- Categories ----

  router.get('/categories', async (req, res) => {
    res.json((await store.listAdminCategories()).map(categoryRow))
  })

  router.post('/categories', async (req, res) => {
    const data = validateCategory(req.body ?? {})
    const row = await store.createCategory(data, new Date().toISOString())
    res.status(201).json(categoryRow(row))
  })

  router.put('/categories/:id', async (req, res) => {
    const id = idParam(req)
    const existing = await store.getCategory(id)
    if (!existing) throw new HttpError(404, 'Category not found.')
    const data = validateCategory(req.body ?? {})
    const row = await store.updateCategory(id, data, new Date().toISOString())
    res.json(categoryRow(row))
  })

  router.delete('/categories/:id', async (req, res) => {
    const id = idParam(req)
    const n = await store.countProductsInCategory(id)
    if (n > 0) {
      throw new HttpError(409, `This category has ${n} product(s). Move or delete them before deleting the category.`)
    }
    const deleted = await store.deleteCategory(id)
    if (!deleted) throw new HttpError(404, 'Category not found.')
    res.json({ ok: true })
  })

  // ---- Industries ----

  router.get('/industries', async (req, res) => {
    res.json((await store.listAdminIndustries()).map(industryRow))
  })

  router.post('/industries', async (req, res) => {
    const data = validateIndustry(req.body ?? {})
    const row = await store.createIndustry(data, new Date().toISOString())
    res.status(201).json(industryRow(row))
  })

  router.put('/industries/:id', async (req, res) => {
    const id = idParam(req)
    const existing = await store.getIndustry(id)
    if (!existing) throw new HttpError(404, 'Industry not found.')
    const data = validateIndustry(req.body ?? {})
    const row = await store.updateIndustry(id, data, new Date().toISOString())
    res.json(industryRow(row))
  })

  router.delete('/industries/:id', async (req, res) => {
    const deleted = await store.deleteIndustry(idParam(req))
    if (!deleted) throw new HttpError(404, 'Industry not found.')
    res.json({ ok: true })
  })

  // ---- Enquiries ----

  router.get('/enquiries', async (req, res) => {
    const rows = await store.listEnquiries({ status: req.query.status, q: req.query.q })
    res.json(rows.map(enquiryRow))
  })

  router.get('/enquiries/:id', async (req, res) => {
    const row = await store.getEnquiry(idParam(req))
    if (!row) throw new HttpError(404, 'Enquiry not found.')
    res.json(enquiryRow(row))
  })

  router.patch('/enquiries/:id', async (req, res) => {
    const id = idParam(req)
    const status = validateStatus(req.body ?? {})
    const row = await store.updateEnquiryStatus(id, status, new Date().toISOString())
    if (!row) throw new HttpError(404, 'Enquiry not found.')
    res.json(enquiryRow(row))
  })

  router.delete('/enquiries/:id', async (req, res) => {
    const deleted = await store.deleteEnquiry(idParam(req))
    if (!deleted) throw new HttpError(404, 'Enquiry not found.')
    res.json({ ok: true })
  })

  // ---- Website content ----

  router.get('/content', async (req, res) => {
    res.json(contentObject(await store.listContent()))
  })

  router.put('/content/:key', async (req, res) => {
    const key = String(req.params.key)
    const value = validateContent(key, req.body?.value)
    await store.upsertContent({ key, value, updatedAt: new Date().toISOString() })
    res.json({ key, value })
  })

  // ---- Image uploads ----

  router.post('/uploads', (req, res, next) => {
    uploader.single('file')(req, res, async (error) => {
      if (error) return next(error)
      if (!req.file) return next(new HttpError(400, 'Choose an image to upload.', { file: 'Choose an image to upload.' }))
      try {
        if (store.kind === 'supabase') {
          const url = await uploadToSupabaseStorage(store.supabase, config.supabaseStorageBucket, req.file)
          return res.status(201).json({ url })
        }
        verifyStoredImage(req.file.path, req.file.mimetype)
        return res.status(201).json({ url: publicUploadPath(req.file) })
      } catch (checkError) {
        return next(checkError)
      }
    })
  })

  return router
}
