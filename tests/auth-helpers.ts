import type { BrowserContext } from '@playwright/test'

export const testUser = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'cava-test@gmail.com', email_confirmed_at: '2026-12-04T00:00:00Z', app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: { full_name: 'Google Test Visitor' }, identities: [{ id: 'identity-test', provider: 'google', identity_data: { email: 'cava-test@gmail.com', email_verified: true, full_name: 'Google Test Visitor' } }], created_at: '2026-12-04T00:00:00Z' }
export function mockSession() {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return { access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: testUser.id, email: testUser.email, exp, aud: 'authenticated', role: 'authenticated' })}.test-signature`, refresh_token: 'test-refresh', token_type: 'bearer', expires_at: exp, expires_in: 3600, user: testUser }
}
export async function mockGoogleSession(context: BrowserContext) {
  const session = mockSession()
  await context.addInitScript(value => localStorage.setItem('cava-auth', JSON.stringify(value)), session)
}
export async function mockGoogleSettings(context: BrowserContext, enabled = true) {
  await context.route('https://*.supabase.co/auth/v1/settings', route => route.fulfill({ json: { external: { google: enabled } } }))
  await context.route('https://*.supabase.co/auth/v1/user', route => route.fulfill({ json: testUser }))
  await context.route('https://*.supabase.co/auth/v1/logout*', route => route.fulfill({ status: 204 }))
}
