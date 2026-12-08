import test from 'node:test'
import assert from 'node:assert/strict'
import { createInquiryHandler } from '../api/inquiry.mjs'

const env = { VITE_SUPABASE_URL: 'https://test.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'public-key', INQUIRY_TO_EMAIL: 'inquiries@example.com' }
const googleUser = { id: 'user-1', email: 'real@gmail.com', email_confirmed_at: '2026-12-04T00:00:00Z', identities: [{ provider: 'google', identity_data: { email: 'real@gmail.com', email_verified: true } }] }
const request = (body = {}, authorization = 'Bearer verified-session') => ({ method: 'POST', headers: { authorization }, body: { message: 'I would like to inquire about Valaya.', requestId: '11111111-1111-4111-8111-111111111111', ...body } })
const response = () => ({ code: 0, data: null, headers: {}, setHeader(name, value) { this.headers[name] = value }, status(code) { this.code = code; return this }, json(data) { this.data = data; return this } })
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

test('guest inquiries are blocked before any network or email request', async () => {
  const handler = createInquiryHandler({ env, fetchImpl: () => { throw new Error('must not be called') } })
  const res = response(); await handler(request({}, ''), res)
  assert.equal(res.code, 401)
})

test('invalid and non-Google sessions cannot submit or send email', async () => {
  for (const user of [null, { ...googleUser, identities: [{ provider: 'email' }] }, { ...googleUser, identities: [{ provider: 'google', identity_data: { email: 'fake@gmail.com', email_verified: true } }] }]) {
    let count = 0
    const handler = createInquiryHandler({ env, fetchImpl: async () => { count++; return user ? reply(user) : reply({}, 401) } })
    const res = response(); await handler(request(), res)
    assert.ok([401, 403].includes(res.code)); assert.equal(count, 1)
  }
})

test('server uses database-derived identity and never accepts a forged name or email', async () => {
  const calls = []
  const handler = createInquiryHandler({ env, fetchImpl: async (url, options) => {
    calls.push({ url, options })
    if (url.endsWith('/user')) return reply(googleUser)
    if (url.includes('/rpc/')) return reply([{ id: 'saved-1', email: 'real@gmail.com', display_name: 'Real Google Name', is_new: true }])
    return reply({ success: 'true' })
  } })
  const res = response(); await handler(request({ email: 'forged@example.com', name: 'Forged name' }), res)
  assert.equal(res.code, 201); assert.equal(res.data.success, true)
  const rpc = JSON.parse(calls[1].options.body)
  assert.deepEqual(Object.keys(rpc).sort(), ['p_message', 'p_request_id'])
  const { url: emailUrl, options: emailOptions } = calls[2]
  assert.equal(emailUrl, 'https://formsubmit.co/ajax/inquiries@example.com')
  assert.equal(emailOptions.headers.Referer, 'https://cava-web-draft.vercel.app/')
  assert.equal(emailOptions.headers.Authorization, undefined)
  const email = JSON.parse(emailOptions.body)
  assert.equal(email.email, 'real@gmail.com'); assert.equal(email.name, 'Real Google Name')
  assert.equal(email._subject, 'CAVA inquiry from Real Google Name')
  assert.equal(email.message, 'I would like to inquire about Valaya.')
  assert.deepEqual(res.data, { success: true, id: 'saved-1' })
})

test('duplicate inquiry receipts do not generate another email', async () => {
  let count = 0
  const handler = createInquiryHandler({ env, fetchImpl: async url => {
    count++
    if (url.endsWith('/user')) return reply(googleUser)
    return reply([{ id: 'saved-1', email: 'real@gmail.com', display_name: 'Real Google Name', is_new: false }])
  } })
  const res = response(); await handler(request(), res)
  assert.equal(res.code, 200); assert.equal(count, 2)
})

test('configured Resend sends only to the owner and uses the verified email for replies', async () => {
  const mailRequests = []
  const handler = createInquiryHandler({ env: { ...env, RESEND_API_KEY: 'test-key' }, fetchImpl: async (url, options) => {
    if (url.endsWith('/user')) return reply(googleUser)
    if (url.includes('/rpc/')) return reply([{ id: 'saved-1', email: 'real@gmail.com', display_name: 'Real Google Name', is_new: true }])
    mailRequests.push({ url, options })
    return reply({ id: 'email-1' })
  } })
  const res = response(); await handler(request({ to: 'forged@example.com', email: 'forged@example.com' }), res)
  assert.equal(res.code, 201)
  assert.equal(mailRequests.length, 1)
  const { url, options } = mailRequests[0]
  assert.equal(url, 'https://api.resend.com/emails')
  assert.equal(options.headers.Authorization, 'Bearer test-key')
  assert.equal(options.headers['Idempotency-Key'], 'cava-inquiry/saved-1')
  const email = JSON.parse(options.body)
  assert.deepEqual(email.to, ['inquiries@example.com'])
  assert.equal(email.reply_to, 'real@gmail.com')
  assert.equal(email.from, 'CAVA Inquiries <onboarding@resend.dev>')
  assert.equal(email.subject, 'CAVA inquiry from Real Google Name')
  assert.match(email.text, /I would like to inquire about Valaya\./)
})

test('database rate limits are enforced before sending notifications', async () => {
  const handler = createInquiryHandler({ env, fetchImpl: async url => url.endsWith('/user') ? reply(googleUser) : reply({ code: 'P0429' }, 400) })
  const res = response(); await handler(request(), res)
  assert.equal(res.code, 429)
})

test('a saved inquiry stays successful if email notification fails', async () => {
  const handler = createInquiryHandler({ env, fetchImpl: async url => {
    if (url.endsWith('/user')) return reply(googleUser)
    if (url.includes('/rpc/')) return reply([{ id: 'saved-1', email: 'real@gmail.com', display_name: 'Real Google Name', is_new: true }])
    return reply({ success: false }, 503)
  } })
  const res = response(); await handler(request(), res)
  assert.equal(res.code, 201); assert.equal(res.data.id, 'saved-1')
})

test('invalid message and oversized requests are rejected', async () => {
  const handler = createInquiryHandler({ env, fetchImpl: () => { throw new Error('must not be called') } })
  for (const message of ['short', 'x'.repeat(4001)]) {
    const res = response(); await handler(request({ message }), res); assert.equal(res.code, 400)
  }
  const req = request(); req.headers['content-length'] = '20000'
  const res = response(); await handler(req, res); assert.equal(res.code, 413)
})
