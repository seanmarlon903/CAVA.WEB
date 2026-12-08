const inquirySite = 'https://cava-web-draft.vercel.app/'

const json = (res, status, data) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json')
  return res.status(status).json(data)
}

export function createInquiryHandler({ fetchImpl = globalThis.fetch, env = process.env } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { error: 'Method not allowed.' }) }
    const authorization = req.headers.authorization
    if (typeof authorization !== 'string' || !/^Bearer \S+$/.test(authorization)) return json(res, 401, { error: 'Please sign in with Google to send an inquiry.' })
    if (Number(req.headers['content-length'] || 0) > 10000) return json(res, 413, { error: 'Your message is too long.' })
    let body
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body } catch { return json(res, 400, { error: 'Invalid inquiry.' }) }
    const message = typeof body?.message === 'string' ? body.message.trim() : ''
    const requestId = body?.requestId
    if (message.length < 10 || message.length > 4000 || typeof requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)) return json(res, 400, { error: 'Enter a message between 10 and 4,000 characters.' })
    const base = env.VITE_SUPABASE_URL?.replace(/\/$/, '')
    const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
    if (!base || !key) return json(res, 503, { error: 'Inquiries are temporarily unavailable. Please try again later.' })
    try {
      const headers = { apikey: key, Authorization: authorization, 'Content-Type': 'application/json' }
      const authResponse = await fetchImpl(`${base}/auth/v1/user`, { headers, signal: AbortSignal.timeout(10000) })
      if (!authResponse.ok) return json(res, authResponse.status >= 500 ? 503 : 401, { error: authResponse.status >= 500 ? 'Sign-in could not be checked. Please try again.' : 'Your sign-in has expired. Please sign in with Google again.' })
      const user = await authResponse.json()
      const googleIdentity = user.identities?.find(identity => identity.provider === 'google' && identity.identity_data?.email_verified === true && identity.identity_data.email?.toLowerCase() === user.email?.toLowerCase())
      if (!user.id || !user.email_confirmed_at || !googleIdentity) return json(res, 403, { error: 'Please use a verified Google account to send an inquiry.' })
      const response = await fetchImpl(`${base}/rest/v1/rpc/submit_cava_inquiry`, { method: 'POST', headers, body: JSON.stringify({ p_message: message, p_request_id: requestId }), signal: AbortSignal.timeout(10000) })
      const rows = await response.json()
      if (!response.ok) {
        if (rows.code === 'P0429') return json(res, 429, { error: 'Please wait before sending another inquiry. You can send up to three per hour.' })
        if (rows.code === '42501' || response.status === 401 || response.status === 403) return json(res, 403, { error: 'Please sign in with your verified Google account again.' })
        return json(res, 503, { error: 'Your inquiry could not be saved. Please try again.' })
      }
      const saved = rows[0]
      if (!saved?.id) return json(res, 503, { error: 'Your inquiry could not be confirmed. Please try again.' })
      // The database derives name/email from the verified Google identity, never from form fields.
      // Only a newly saved inquiry generates an email; retries return the existing receipt.
      const inquiryRecipient = env.INQUIRY_TO_EMAIL?.trim()
      if (saved.is_new && !inquiryRecipient) {
        console.warn('CAVA inquiry saved; INQUIRY_TO_EMAIL is missing.')
      }
      if (saved.is_new && inquiryRecipient) {
        const resendKey = env.RESEND_API_KEY?.trim()
        const provider = resendKey ? 'Resend' : 'FormSubmit'
        try {
          const subject = `CAVA inquiry from ${saved.display_name}`
          const notification = resendKey ? await fetchImpl('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${resendKey}`,
              'Idempotency-Key': `cava-inquiry/${saved.id}`,
            },
            signal: AbortSignal.timeout(8000),
            body: JSON.stringify({
              from: env.RESEND_FROM_EMAIL?.trim() || 'CAVA Inquiries <onboarding@resend.dev>',
              to: [inquiryRecipient],
              reply_to: saved.email,
              subject,
              text: `Name: ${saved.display_name}\nEmail: ${saved.email}\n\n${message}`,
            }),
          }) : await fetchImpl(`https://formsubmit.co/ajax/${inquiryRecipient}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', Referer: inquirySite },
            signal: AbortSignal.timeout(8000),
            body: JSON.stringify({
              _url: inquirySite,
              _subject: subject,
              _captcha: 'false',
              name: saved.display_name,
              email: saved.email,
              message,
            }),
          })
          const result = notification.ok ? await notification.json().catch(() => null) : null
          const accepted = resendKey ? typeof result?.id === 'string' && result.id.length > 0 : [true, 'true'].includes(result?.success)
          if (!resendKey && typeof result?.message === 'string' && /activat|confirm your/i.test(result.message)) {
            console.warn('CAVA inquiry saved; FormSubmit requires activation.')
          } else if (!notification.ok || !accepted) {
            console.warn(`CAVA inquiry saved; ${provider} did not confirm the email (HTTP ${notification.status}${notification.ok ? ', no success confirmation' : ''}).`)
          }
        } catch (error) {
          const reason = error?.name === 'TimeoutError' ? 'request timed out' : 'connection failed'
          console.warn(`CAVA inquiry saved; ${provider} ${reason}.`)
        }
      }
      return json(res, saved.is_new ? 201 : 200, { success: true, id: saved.id })
    } catch { return json(res, 503, { error: 'Your inquiry could not be confirmed. Please try again; the same inquiry will not be saved twice.' }) }
  }
}

export default createInquiryHandler()
