import { expect, test } from '@playwright/test'
import { mockGoogleSession, mockGoogleSettings, mockSession } from './auth-helpers'

test.beforeEach(async ({ context }) => {
  await mockGoogleSettings(context)
  await context.route('https://*.supabase.co/rest/v1/**', route => route.fulfill({ json: [] }))
})

test('guests can browse and read reviews but cannot submit either form', async ({ page }) => {
  await page.goto('/#catalog')
  await expect(page.locator('#catalog .product-card')).toHaveCount(30)
  await page.getByRole('button', { name: 'Rate and review Valaya', exact: true }).click()
  const detail = page.locator('.fragrance-dialog')
  await expect(detail.getByRole('button', { name: 'Continue with Google' })).toHaveCount(0)
  await detail.getByRole('button', { name: 'Write', exact: true }).click()
  const googleButton = page.getByRole('dialog', { name: 'Review Valaya' }).getByRole('button', { name: 'Continue with Google' })
  await expect(googleButton).toBeVisible()
  await expect(googleButton).toHaveCSS('border-radius', '999px')
  await expect.poll(() => googleButton.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const sheet = page.getByRole('dialog', { name: 'Review Valaya' })
  await expect(sheet.getByRole('button', { name: 'Post', exact: true })).toHaveCount(0)
  await expect(sheet.getByRole('textbox')).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Close review sheet' }).click()
  await page.getByRole('button', { name: 'Close fragrance details' }).click()
  await page.getByRole('button', { name: 'Close catalog' }).click()
  await expect(page.locator('.contact-form').getByRole('button', { name: 'Send Message', exact: true })).toBeDisabled()
})

test('Google authorization uses PKCE and preserves an inquiry draft', async ({ page }) => {
  let authorizationUrl = ''
  await page.route('https://*.supabase.co/auth/v1/authorize**', route => { authorizationUrl = route.request().url(); return route.fulfill({ contentType: 'text/html', body: '<p>Google authorization</p>' }) })
  await page.goto('/#contact')
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Please tell me more about Lacoste White.')
  await page.locator('.contact-form').getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page.getByText('Google authorization', { exact: true })).toBeVisible()
  const url = new URL(authorizationUrl)
  expect(url.searchParams.get('provider')).toBe('google')
  expect(url.searchParams.get('code_challenge')).toBeTruthy()
  expect(url.searchParams.get('code_challenge_method')).toBe('s256')
  expect(url.searchParams.get('redirect_to')).toBe('http://127.0.0.1:5174/')
  await page.goto('/#contact')
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toHaveValue('Please tell me more about Lacoste White.')
})

test('PKCE callback restores the selected fragrance review', async ({ page, context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('cava-auth-code-verifier', JSON.stringify('test-pkce-verifier'))
    sessionStorage.setItem('cava-auth-return', '#catalog')
    sessionStorage.setItem('cava-auth-review', 'cava-24')
  })
  await context.route('https://*.supabase.co/auth/v1/token**', route => route.fulfill({ json: mockSession() }))
  await page.goto('/?code=test-oauth-code')
  await expect(page.getByRole('dialog', { name: 'Valaya', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Review Valaya' }).getByRole('button', { name: 'Post', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/#catalog$/)
})

test('signed-in inquiry uses a verified session, preserves a failed draft, and reuses its receipt ID', async ({ page, context }) => {
  await mockGoogleSession(context)
  const calls: { body: Record<string, string>; authorization: string }[] = []
  await page.route('**/api/inquiry', route => {
    calls.push({ body: route.request().postDataJSON(), authorization: route.request().headers().authorization })
    return route.fulfill({ status: calls.length === 1 ? 503 : 201, json: calls.length === 1 ? { error: 'Please try again.' } : { success: true, id: 'saved-inquiry' } })
  })
  await page.goto('/#contact')
  const form = page.locator('.contact-form')
  await expect(form.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue('cava-test@gmail.com')
  await expect(form.getByRole('textbox', { name: 'Email', exact: true })).toHaveAttribute('readonly', '')
  await form.getByRole('textbox', { name: 'Message', exact: true }).fill('I would like to inquire about Summer.')
  await form.getByRole('button', { name: 'Send Message', exact: true }).click()
  await expect(form.getByRole('status')).toHaveText('Please try again.')
  await expect(form.getByRole('textbox', { name: 'Message', exact: true })).toHaveValue('I would like to inquire about Summer.')
  await form.getByRole('button', { name: 'Send Message', exact: true }).click()
  await expect(form.getByRole('status')).toContainText('has been received')
  expect(calls[0].authorization).toMatch(/^Bearer /)
  expect(Object.keys(calls[0].body).sort()).toEqual(['message', 'requestId'])
  expect(calls[1].body.requestId).toBe(calls[0].body.requestId)
  await form.getByRole('button', { name: 'Sign out' }).click()
  await expect(form.getByRole('button', { name: 'Send Message', exact: true })).toBeDisabled()
})

test('unconfigured Google provider shows an honest unavailable state', async ({ page, context }) => {
  await mockGoogleSettings(context, false)
  await page.goto('/#contact')
  const form = page.locator('.contact-form')
  await expect(form.getByText('Google sign-in will be available soon.')).toBeVisible()
  await expect(form.getByRole('button', { name: 'Send Message', exact: true })).toBeDisabled()
  await expect(form.getByRole('button', { name: 'Continue with Google' })).toHaveCount(0)
})
