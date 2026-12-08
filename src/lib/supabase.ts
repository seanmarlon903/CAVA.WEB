import { createClient } from '@supabase/supabase-js'

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
export const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey, {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true, storageKey: 'cava-auth' },
}) : null

export async function requireAccessToken() {
  if (!supabase) throw new Error('Sign-in is temporarily unavailable.')
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session) throw new Error('Please sign in with Google to continue.')
  return data.session.access_token
}

export function saveDraft(key: string, value: string) {
  try { sessionStorage.setItem(key, value) } catch { /* Draft storage is optional. */ }
}
export function readDraft(key: string) {
  try { return sessionStorage.getItem(key) ?? '' } catch { return '' }
}
