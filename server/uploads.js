import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { HttpError } from './validation.js'

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

const TYPES = {
  'image/jpeg': { ext: '.jpg', magic: [[0xff, 0xd8, 0xff]] },
  'image/png': { ext: '.png', magic: [[0x89, 0x50, 0x4e, 0x47]] },
  'image/webp': { ext: '.webp', magic: [[0x52, 0x49, 0x46, 0x46]], extra: { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] } },
}

function matchesSignature(buffer, type) {
  if (!type || buffer.length < 12) return false
  const startsWith = type.magic.some((bytes) => bytes.every((byte, i) => buffer[i] === byte))
  if (!startsWith) return false
  if (!type.extra) return true
  return type.extra.bytes.every((byte, i) => buffer[type.extra.offset + i] === byte)
}

function randomFilename(mimetype) {
  const type = TYPES[mimetype]
  return `${crypto.randomBytes(16).toString('hex')}${type ? type.ext : ''}`
}

function imageFileFilter(req, file, cb) {
  if (!TYPES[file.mimetype]) {
    return cb(new HttpError(400, 'Upload a JPEG, PNG or WebP image.', { file: 'Unsupported file type.' }))
  }
  cb(null, true)
}

/** Accepts one JPEG, PNG or WebP file up to 5 MB, stored under a random name on local disk. */
export function createUploader(uploadDir) {
  fs.mkdirSync(uploadDir, { recursive: true })
  return multer({
    storage: multer.diskStorage({
      destination: uploadDir,
      filename: (req, file, cb) => cb(null, randomFilename(file.mimetype)),
    }),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    fileFilter: imageFileFilter,
  })
}

/** Accepts one JPEG, PNG or WebP file up to 5 MB in memory for uploading to Supabase Storage. */
export function createMemoryUploader() {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    fileFilter: imageFileFilter,
  })
}

/** Confirms an in-memory buffer really is the image type it claims to be. */
export function verifyImageBuffer(buffer, mimetype) {
  if (!matchesSignature(buffer, TYPES[mimetype])) {
    throw new HttpError(400, 'The file is not a valid image.', { file: 'The file is not a valid image.' })
  }
}

/** Confirms the saved file really is the image type it claims to be. */
export function verifyStoredImage(filePath, mimetype) {
  const buffer = Buffer.alloc(16)
  const fd = fs.openSync(filePath, 'r')
  try {
    fs.readSync(fd, buffer, 0, buffer.length, 0)
  } finally {
    fs.closeSync(fd)
  }
  const ok = matchesSignature(buffer, TYPES[mimetype])
  if (!ok) {
    fs.rmSync(filePath, { force: true })
    throw new HttpError(400, 'The file is not a valid image.', { file: 'The file is not a valid image.' })
  }
}

export async function uploadToSupabaseStorage(supabase, bucket, file) {
  verifyImageBuffer(file.buffer, file.mimetype)
  const filename = randomFilename(file.mimetype)
  const { error } = await supabase.storage.from(bucket).upload(filename, file.buffer, {
    contentType: file.mimetype,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(filename)
  return data.publicUrl
}

export function publicUploadPath(file) {
  return `/uploads/${path.basename(file.filename)}`
}
