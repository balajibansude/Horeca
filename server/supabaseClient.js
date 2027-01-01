import { createClient } from '@supabase/supabase-js'

export function createSupabaseAdmin(url, secretKey) {
  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
