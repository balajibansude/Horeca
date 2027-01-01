import { createSupabaseAdmin } from '../supabaseClient.js'
import { createSupabaseStore } from './supabaseStore.js'

/** Creates a Supabase store when Supabase credentials are set; otherwise falls back to local SQLite. */
export async function createStore(config) {
  if (config.useSupabase) {
    const supabase = createSupabaseAdmin(config.supabaseUrl, config.supabaseServiceKey)
    return createSupabaseStore(supabase)
  }
  const [{ openDatabase }, { createSqliteStore }] = await Promise.all([
    import('../db.js'),
    import('./sqliteStore.js'),
  ])
  const db = openDatabase(config.databasePath)
  return createSqliteStore(db)
}
