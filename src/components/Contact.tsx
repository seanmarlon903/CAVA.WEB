import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { brand } from '../data/brand'
import { Reveal } from './Reveal'
import { GoogleAccount } from './GoogleAccount'
import { useAuth } from '../utils/authContext'
import { readDraft, requireAccessToken, saveDraft } from '../lib/supabase'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import '../styles/contact.css'
import { BlobEffect } from './BlobEffect'

export function Contact() {
  const [status, setStatus] = useState('')
  const [sending, setSending] = useState(false)
  const { session, loading } = useAuth()
  const requestId = useRef(readDraft('cava-inquiry-request') || '')
  const [initialMessage] = useState(() => readDraft('cava-inquiry-draft'))
  const [messageLength, setMessageLength] = useState(initialMessage.length)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!session || loading) { setStatus('Please sign in with Google to send your inquiry.'); return }
    if (!form.reportValidity() || sending) return
    const message = String(new FormData(form).get('message') ?? '').trim()
    if (message.length < 10) { setStatus('Please enter at least 10 characters.'); return }
    if (!requestId.current) requestId.current = crypto.randomUUID()
    saveDraft('cava-inquiry-request', requestId.current)
    saveDraft('cava-inquiry-draft', message)
    setSending(true); setStatus('Sending your inquiry...')
    try {
      const token = await requireAccessToken()
      const response = await fetch('/api/inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message, requestId: requestId.current }), signal: AbortSignal.timeout(30000),
      })
      const result = await response.json()
      if (!response.ok || result.success !== true) throw new Error(result.error || 'Your inquiry could not be sent. Please try again.')
      form.reset(); requestId.current = ''
      setMessageLength(0)
      const textarea = form.elements.namedItem('message') as HTMLTextAreaElement | null
      if (textarea) { textarea.value = ''; textarea.defaultValue = '' }
      saveDraft('cava-inquiry-draft', ''); saveDraft('cava-inquiry-request', '')
      setStatus('Your inquiry has been received. Thank you for contacting CAVA!')
    } catch (error) {
      setStatus(error instanceof Error && error.name !== 'TimeoutError' && error.name !== 'TypeError' ? error.message : 'Your inquiry could not be confirmed. Please try again; the same inquiry will not be saved twice.')
    } finally { setSending(false) }
  }
  const profileName = session?.user.user_metadata?.full_name || session?.user.user_metadata?.name || 'Google account'
  return <section id="contact" className="contact-section page-width"><Reveal className="contact-copy"><span className="eyebrow">CONTACT</span><h2>Get In Touch</h2><p className="contact-invitation">A question, a conversation, or a new signature—we’d love to hear from you.</p>{(brand.phone || brand.email || brand.address) && <dl className="contact-details">{brand.phone && <div><dt>PHONE</dt><dd><a href={brand.phoneHref}>{brand.phone.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3')}</a></dd></div>}{brand.email && <div><dt>EMAIL</dt><dd><a href={'mailto:' + brand.email}>{brand.email}</a></dd></div>}{brand.address && <div><dt>ADDRESS</dt><dd>{brand.address}</dd></div>}</dl>}<div className="social-links">{brand.instagram && <a href={brand.instagram}>Instagram <ArrowUpRight size={12} aria-hidden="true" /></a>}{brand.facebook && <a href={brand.facebook}>Facebook <ArrowUpRight size={12} aria-hidden="true" /></a>}</div></Reveal><Reveal><form className="contact-form" onSubmit={submit}>
    <GoogleAccount purpose="inquiry" />
    {session && <><label>Name<input name="name" value={profileName} readOnly /></label><label>Email<input name="email" type="email" value={session.user.email ?? ''} readOnly /></label></>}
    <div className="contact-message"><div className="contact-message-heading"><label htmlFor="contact-message">Message</label><span id="contact-message-count">{messageLength}/1000</span></div><textarea id="contact-message" aria-describedby="contact-message-count" required name="message" minLength={10} maxLength={1000} rows={5} defaultValue={initialMessage} onChange={event => { setMessageLength(event.target.value.length); saveDraft('cava-inquiry-draft', event.target.value); requestId.current = ''; saveDraft('cava-inquiry-request', '') }} placeholder="Tell us what is on your mind..." /></div>
    <div className="contact-form-actions"><button type="submit" className="solid-button blob-button" disabled={sending || loading || !session}>{sending ? 'Sending...' : 'Send Message'}<ArrowRight size={16} aria-hidden="true" /><BlobEffect /></button><p className="contact-privacy">Shared privately with CAVA.</p></div><p className="form-status" role="status">{status}</p>
  </form></Reveal></section>
}
