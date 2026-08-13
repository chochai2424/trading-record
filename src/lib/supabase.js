import { createClient } from '@supabase/supabase-js'

// Read config from Vite env. If it's missing we don't throw — the app still
// boots so you can see the UI; AuthForm shows a "configure Supabase" notice.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** True only when both env vars are present. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/** The Supabase client, or null when env is not configured yet. */
export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null
