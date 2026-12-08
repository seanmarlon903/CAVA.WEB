import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseKey, supabaseUrl, readDraft, saveDraft } from '../lib/supabase'
import { AuthContext } from '../utils/authContext'
import '../styles/auth.css'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [signingIn, setSigningIn] = useState(false)
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(supabaseUrl && supabaseKey ? null : false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return
      setSession(next); setLoading(false)
    })
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      setSession(data.session); setLoading(false)
      if (sessionError) setError('Sign-in could not be completed. Please try again.')
      if (data.session) {
        const returnHash = readDraft('cava-auth-return')
        if (/^#(?:catalog(?:\?category=[^#]*)?|contact)$/.test(returnHash)) {
          window.history.replaceState(null, '', window.location.pathname + returnHash)
          saveDraft('cava-auth-return', '')
          window.dispatchEvent(new HashChangeEvent('hashchange'))
          if (returnHash === '#contact') document.getElementById('contact')?.scrollIntoView()
        }
      }
    }).catch(() => { if (active) { setLoading(false); setError('Sign-in could not be checked. Please try again.') } })
    const params = new URLSearchParams(window.location.search)
    if (params.has('error') || params.has('error_description')) {
      queueMicrotask(() => { if (active) setError('Google sign-in was cancelled or could not be completed. Please try again.') })
      window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    }
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return
    const controller = new AbortController()
    void fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey }, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) })
      .then(async response => { if (!response.ok) throw new Error(); return response.json() })
      .then(settings => { if (!controller.signal.aborted) setGoogleEnabled(settings.external?.google === true) })
      .catch(() => { /* The sign-in button can retry a transient settings failure. */ })
    return () => controller.abort()
  }, [])

  async function signIn(fragranceId?: string) {
    if (!supabase || signingIn) return
    setError(''); setSigningIn(true)
    saveDraft('cava-auth-return', window.location.hash.startsWith('#catalog') ? window.location.hash : '#contact')
    saveDraft('cava-auth-review', fragranceId ?? '')
    const inquiry = document.querySelector<HTMLTextAreaElement>('textarea[name="message"]')
    if (inquiry) saveDraft('cava-inquiry-draft', inquiry.value.slice(0, 4000))
    try {
      const { error: signInError } = await supabase.auth.signInWithOAuth({ provider: 'google', options: {
        redirectTo: window.location.origin + '/', queryParams: { prompt: 'select_account' },
      } })
      if (signInError) throw signInError
    } catch { setError('Google sign-in could not be started. Please try again later.'); setSigningIn(false) }
  }

  async function signOut() {
    if (!supabase) return
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
    if (signOutError) setError('Sign-out could not be completed. Please try again.')
    else { setSession(null); setError(''); saveDraft('cava-auth-review', '') }
  }

  return <AuthContext.Provider value={{ session, loading, signingIn, googleEnabled, error, signIn, signOut }}>
    {error && <div className="auth-notification" role="alert">{error}<button type="button" onClick={() => setError('')} aria-label="Dismiss sign-in message">Close</button></div>}
    {children}
  </AuthContext.Provider>
}
