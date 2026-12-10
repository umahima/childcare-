import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage } from '../api/http.js'
import { useAuth } from '../auth/useAuth.js'

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await requestPasswordReset(email)
      setMessage(result.developmentToken ? `Development reset link: ${window.location.origin}/reset-password?token=${result.developmentToken}` : result.message)
    } catch (requestError) { setError(apiErrorMessage(requestError)) } finally { setBusy(false) }
  }
  return <div className="auth-page"><div className="auth-card"><div className="auth-intro"><h1>Reset your <em>password.</em></h1><p>Enter the email for your parent or provider account.</p></div><form className="auth-form" onSubmit={submit}><label>Email address<input name="email" type="email" required autoComplete="email" /></label>{error && <p className="auth-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}<button className="button button-full" disabled={busy}>{busy ? 'Sending…' : 'Request reset'}</button><p className="auth-switch"><Link to="/login">Back to login</Link></p></form></div></div>
}
