export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?\d{10,13}$/
const IMAGE_PATH = /^\/(images|uploads)\/[A-Za-z0-9._-]+$/
const SUPABASE_PUBLIC_IMAGE_URL = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/[a-z0-9_-]+\/[A-Za-z0-9._-]+$/i

function isAllowedImageUrl(value) {
  return IMAGE_PATH.test(value) || SUPABASE_PUBLIC_IMAGE_URL.test(value)
}
export const ICON_KEYS = ['building', 'hospital', 'utensils', 'briefcase', 'factory', 'package', 'flask', 'store', 'hotel', 'school']
export const CONTENT_KEYS = ['hero', 'about', 'mission_vision', 'why_choose', 'equipment', 'contact', 'footer', 'social']
export const ENQUIRY_STATUSES = ['pending', 'contacted', 'completed']

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function validator() {
  const fields = {}
  const fail = (key, message) => {
    fields[key] = fields[key] || message
  }
  return {
    fields,
    fail,
    text(input, key, { label = key, required = false, max = 200, min = 0 } = {}) {
      const value = input?.[key] == null ? '' : String(input[key]).trim()
      if (required && !value) fail(key, `${label} is required.`)
      else if (value && value.length < min) fail(key, `${label} must be at least ${min} characters.`)
      else if (value.length > max) fail(key, `${label} must be ${max} characters or fewer.`)
      return value
    },
    bool(input, key, fallback = false) {
      const value = input?.[key]
      if (value === undefined) return fallback
      return value === true || value === 'true' || value === 1 || value === '1'
    },
    int(input, key, fallback = 0) {
      const number = Number(input?.[key])
      return Number.isFinite(number) ? Math.trunc(number) : fallback
    },
    list(input, key, { label = key, max = 20, itemMax = 200 } = {}) {
      const raw = input?.[key]
      if (raw == null) return []
      if (!Array.isArray(raw)) {
        fail(key, `${label} must be a list.`)
        return []
      }
      const items = raw.map((item) => String(item ?? '').trim()).filter(Boolean)
      if (items.length > max) fail(key, `${label} can have at most ${max} entries.`)
      if (items.some((item) => item.length > itemMax)) fail(key, `Each ${label.toLowerCase()} entry must be ${itemMax} characters or fewer.`)
      return items.slice(0, max)
    },
    specs(input, key = 'specs') {
      const raw = input?.[key]
      if (raw == null) return []
      if (!Array.isArray(raw)) {
        fail(key, 'Specifications must be a list.')
        return []
      }
      const rows = raw
        .map((row) => ({ label: String(row?.label ?? '').trim(), value: String(row?.value ?? '').trim() }))
        .filter((row) => row.label || row.value)
      if (rows.length > 30) fail(key, 'Specifications can have at most 30 rows.')
      if (rows.some((row) => !row.label || row.label.length > 80 || row.value.length > 200)) {
        fail(key, 'Each specification needs a label (80 characters max) and a value (200 characters max).')
      }
      return rows.slice(0, 30)
    },
    imagePath(input, key = 'imageUrl') {
      const value = input?.[key] == null ? '' : String(input[key]).trim()
      if (value && !isAllowedImageUrl(value)) {
        fail(key, 'Image must be uploaded through the dashboard.')
        return ''
      }
      return value
    },
    email(input, key = 'email', { required = false, label = 'Email' } = {}) {
      const value = input?.[key] == null ? '' : String(input[key]).trim().toLowerCase()
      if (!value) {
        if (required) fail(key, `${label} is required.`)
      } else if (value.length > 254 || !EMAIL.test(value)) {
        fail(key, `Enter a valid ${label.toLowerCase()}.`)
      }
      return value
    },
    phone(input, key = 'phone') {
      const raw = input?.[key] == null ? '' : String(input[key]).trim()
      const digits = raw.replace(/[\s()-]/g, '')
      if (!digits) fail(key, 'Phone number is required.')
      else if (!PHONE.test(digits)) fail(key, 'Enter a valid phone number (10 to 13 digits).')
      return digits
    },
    check() {
      if (Object.keys(fields).length) throw new HttpError(400, 'Please correct the highlighted fields.', fields)
    },
  }
}

export function validateProduct(body) {
  const v = validator()
  const data = {
    name: v.text(body, 'name', { label: 'Product name', required: true, max: 120 }),
    categoryId: body?.categoryId ? v.int(body, 'categoryId', null) : null,
    shortDescription: v.text(body, 'shortDescription', { label: 'Short description', max: 300 }),
    description: v.text(body, 'description', { label: 'Description', max: 4000 }),
    features: v.list(body, 'features', { label: 'Features', max: 20, itemMax: 200 }),
    specs: v.specs(body, 'specs'),
    sizeCapacity: v.text(body, 'sizeCapacity', { label: 'Size or capacity', max: 120 }),
    imageUrl: v.imagePath(body, 'imageUrl'),
    visible: v.bool(body, 'visible', true),
    specsVerified: v.bool(body, 'specsVerified', false),
    sortOrder: v.int(body, 'sortOrder', 0),
  }
  v.check()
  return data
}

export function validateCategory(body) {
  const v = validator()
  const name = v.text(body, 'name', { label: 'Category name', required: true, max: 80 })
  const data = {
    name,
    slug: slugify(body?.slug || name),
    description: v.text(body, 'description', { label: 'Description', max: 500 }),
    imageUrl: v.imagePath(body, 'imageUrl'),
    visible: v.bool(body, 'visible', true),
    sortOrder: v.int(body, 'sortOrder', 0),
  }
  if (!data.slug) v.fail('slug', 'Category name must include letters or numbers.')
  v.check()
  return data
}

export function validateIndustry(body) {
  const v = validator()
  const icon = String(body?.icon || 'building')
  if (!ICON_KEYS.includes(icon)) v.fail('icon', 'Choose an icon from the list.')
  const data = {
    name: v.text(body, 'name', { label: 'Industry name', required: true, max: 80 }),
    description: v.text(body, 'description', { label: 'Description', max: 500 }),
    icon,
    solutions: v.list(body, 'solutions', { label: 'Solutions', max: 10, itemMax: 150 }),
    imageUrl: v.imagePath(body, 'imageUrl'),
    visible: v.bool(body, 'visible', true),
    sortOrder: v.int(body, 'sortOrder', 0),
  }
  v.check()
  return data
}

export function validateEnquiry(body) {
  const v = validator()
  // Honeypot: real users never fill this hidden field.
  if (body?.website) throw new HttpError(400, 'Your enquiry could not be accepted.')
  const data = {
    fullName: v.text(body, 'fullName', { label: 'Full name', required: true, min: 2, max: 100 }),
    company: v.text(body, 'company', { label: 'Company name', max: 150 }),
    phone: v.phone(body, 'phone'),
    email: v.email(body, 'email', { label: 'Email' }),
    interest: v.text(body, 'interest', { label: 'Product or service', max: 150 }),
    productId: body?.productId ? v.int(body, 'productId', 0) : null,
    message: v.text(body, 'message', { label: 'Message', required: true, min: 10, max: 2000 }),
    source: body?.source === 'product' ? 'product' : 'contact',
  }
  v.check()
  return data
}

export function validateContent(key, value) {
  if (!CONTENT_KEYS.includes(key)) throw new HttpError(404, 'Unknown content section.')
  if (value === null || typeof value !== 'object') {
    throw new HttpError(400, 'Content must be an object.', { value: 'Content must be an object.' })
  }
  const json = JSON.stringify(value)
  if (json.length > 40000) throw new HttpError(400, 'This section is too large.', { value: 'Content is too long.' })
  // Links and images from the dashboard end up in href/src attributes, so they are restricted here.
  if (key === 'social') {
    const bad = (value.links || []).some((link) => !/^https:\/\/[^\s]+$/.test(String(link?.url || '')))
    if (bad) throw new HttpError(400, 'Social links must start with https://.', { value: 'Social links must start with https://.' })
  }
  if (key === 'equipment' || key === 'why_choose') {
    for (const item of value.items || []) {
      if (item?.imageUrl && !isAllowedImageUrl(String(item.imageUrl))) {
        throw new HttpError(400, 'Images must be uploaded through the dashboard.', { value: 'Images must be uploaded through the dashboard.' })
      }
    }
  }
  return value
}

export function validatePasswordChange(body) {
  const v = validator()
  const current = v.text(body, 'currentPassword', { label: 'Current password', required: true, max: 200 })
  const next = v.text(body, 'newPassword', { label: 'New password', required: true, max: 200 })
  if (next && next.length < 12) v.fail('newPassword', 'New password must be at least 12 characters.')
  v.check()
  return { current, next }
}

export function validateLogin(body) {
  const v = validator()
  const email = v.email(body, 'email', { required: true })
  const password = v.text(body, 'password', { label: 'Password', required: true, max: 200 })
  v.check()
  return { email, password }
}

export function validateStatus(body) {
  const status = String(body?.status || '')
  if (!ENQUIRY_STATUSES.includes(status)) throw new HttpError(400, 'Invalid status.', { status: 'Choose pending, contacted or completed.' })
  return status
}
