import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiErrorMessage } from '../api/http.js'
import { useAuth } from '../auth/useAuth.js'

export default function ResetPassword() {
  const [params] = useSearchParams(); const navigate = useNavigate(); const { resetPassword } = useAuth()
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const password = form.get('password')
    if (password !== form.get('confirmPassword')) return setError('Passwords do not match.')
    setBusy(true); setError('')
    try { const user = await resetPassword(params.get('token') || '', password); navigate(user.role === 'provider' ? '/provider' : '/dashboard', { replace: true }) } catch (requestError) { setError(apiErrorMessage(requestError)) } finally { setBusy(false) }
  }
  return <div className="auth-page"><div className="auth-card"><div className="auth-intro"><h1>Choose a new <em>password.</em></h1></div><form className="auth-form" onSubmit={submit}><label>New password<input name="password" type="password" minLength="12" maxLength="128" required autoComplete="new-password" /></label><label>Confirm password<input name="confirmPassword" type="password" minLength="12" maxLength="128" required autoComplete="new-password" /></label>{error && <p className="auth-error" role="alert">{error}</p>}<button className="button button-full" disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</button><p className="auth-switch"><Link to="/login">Back to login</Link></p></form></div></div>
}
