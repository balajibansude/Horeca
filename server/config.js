import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

function flag(value, fallback) {
  if (value === undefined || value === '') return fallback
  return value === 'true' || value === '1'
}

const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim()
const supabaseServiceKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()

export const config = {
  root,
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: process.env.DATABASE_PATH || path.join(root, 'data', 'horeca.db'),
  uploadDir: process.env.UPLOAD_DIR || path.join(root, 'uploads'),
  distDir: path.join(root, 'dist'),
  // Supabase takes precedence whenever its server URL and secret/service_role key are configured.
  supabaseUrl,
  supabaseServiceKey,
  supabaseStorageBucket: (process.env.SUPABASE_STORAGE_BUCKET || 'uploads').trim(),
  useSupabase: Boolean(supabaseUrl && supabaseServiceKey),
  trustProxy: process.env.VERCEL ? 1 : false,
  // Secure cookies are on automatically in production (including Vercel); override with COOKIE_SECURE=true|false
  cookieSecure: flag(process.env.COOKIE_SECURE, process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)),
  sessionHours: Number(process.env.SESSION_HOURS) || 8,
  // Anonymous enquiries allowed per network per hour.
  enquiryLimit: Number(process.env.ENQUIRY_LIMIT_PER_HOUR) || 10,
  // Used only to create the single administrator the first time the server starts.
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminBootstrapPassword: process.env.ADMIN_PASSWORD || '',
}
