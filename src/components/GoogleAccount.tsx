import { useAuth } from '../utils/authContext'

export function GoogleAccount({ purpose, fragranceId }: { purpose: 'review' | 'inquiry'; fragranceId?: string }) {
  const { session, loading, signingIn, googleEnabled, error, signIn, signOut } = useAuth()
  if (loading) return <p className="auth-status" role="status">Checking sign-in…</p>
  if (session) return <div className="google-account"><p>Signed in as <span>{session.user.email}</span></p><button type="button" className="text-link" onClick={() => void signOut()}>Sign out</button></div>
  return <div className="google-sign-in">
    {purpose === 'inquiry' ? <div className="contact-identity-copy"><strong>Verify your identity</strong><p>Sign in to send an inquiry directly to our team.</p></div> : <><p>Sign in with Google to rate this scent and leave a review.</p><p className="auth-privacy-links"><a href="/privacy.html" target="_blank" rel="noreferrer">Privacy Policy</a><span aria-hidden="true"> · </span><a href="/terms.html" target="_blank" rel="noreferrer">Website Terms</a></p></>}
    {googleEnabled === false ? <p className="auth-status" role="status">Google sign-in will be available soon.</p> : (
      <button className="google-sign-in-button" type="button" disabled={signingIn} onClick={() => void signIn(fragranceId)}>
        <img src="/brand/google-g.png" width={18} height={18} alt="" />
        {signingIn ? 'Opening Google…' : 'Continue with Google'}
      </button>
    )}
    {error && <p className="auth-status" role="alert">{error}</p>}
  </div>
}
