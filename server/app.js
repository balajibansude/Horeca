import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import multer from 'multer'
import { adminRouter } from './routes/admin.js'
import { publicRouter } from './routes/public.js'
import { createMemoryUploader, createUploader } from './uploads.js'
import { HttpError } from './validation.js'

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (req.path.startsWith('/api/admin')) res.setHeader('Cache-Control', 'no-store')
  next()
}

function errorHandler() {
  // Express requires four arguments to recognise an error handler.
  return (error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message, fields: error.fields })
    }
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE'
      return res.status(tooLarge ? 413 : 400).json({
        error: tooLarge ? 'The image is larger than 5 MB.' : 'The upload could not be processed.',
        fields: { file: tooLarge ? 'Image must be 5 MB or smaller.' : 'Upload a valid image.' },
      })
    }
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'The request body is not valid JSON.' })
    }
    if (error?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'The request is too large.' })
    }
    console.error('[server] Unexpected error:', error)
    res.status(500).json({ error: 'Something went wrong. Please try again.' })
  }
}

/** Builds the Express app. Store and uploader are injected so tests can use temporary storage. */
export function createApp({ store, config }) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', config.trustProxy ?? false)
  app.use(securityHeaders)
  app.use(express.json({ limit: '100kb' }))

  const uploader = store.kind === 'supabase' ? createMemoryUploader() : createUploader(config.uploadDir)

  app.use('/api', publicRouter(store, { enquiryLimit: config.enquiryLimit }))
  app.use('/api/admin', adminRouter(store, { config, uploader }))

  if (store.kind !== 'supabase') {
    app.use(
      '/uploads',
      express.static(config.uploadDir, {
        dotfiles: 'deny',
        index: false,
        setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
      }),
    )
  }

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

  // Serve the built frontend in standalone production; on Vercel the CDN serves dist/.
  if (!process.env.VERCEL && fs.existsSync(path.join(config.distDir, 'index.html'))) {
    app.use(express.static(config.distDir, { index: false, maxAge: '1h' }))
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      res.sendFile(path.join(config.distDir, 'index.html'))
    })
  }

  app.use(errorHandler())
  return app
}
