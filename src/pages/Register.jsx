import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Heart, UserRound, UsersRound } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiErrorMessage } from '../api/http.js'
import { useAuth } from '../auth/useAuth.js'

export default function Register() {
  const [params] = useSearchParams()
  const [role, setRole] = useState(params.get('role') === 'provider' ? 'provider' : 'parent')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { register } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setError('')
    setLoading(true)
    const form = new FormData(event.currentTarget)
    const account = {
      role,
      name: form.get('name'),
      email: form.get('email'),
      phone: form.get('phone'),
      password: form.get('password'),
      ...(role === 'provider' ? { centerName: form.get('centerName') } : {}),
    }
    try {
      const user = await register(account)
      navigate(user.role === 'provider' ? '/provider' : '/dashboard', { replace: true })
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Account could not be created. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page register-page">
      <div className="auth-card register-card">
        <Link className="back-link" to="/"><ArrowLeft size={15} /> Back home</Link>
        <div className="auth-intro"><span className="auth-heart"><Heart size={20} /></span><p className="eyebrow"><span /> A little hello</p><h1>Let’s get<br /><em>started.</em></h1><p>Tell us a little about you.</p></div>
        <div className="role-picker" role="group" aria-label="Choose account type"><button type="button" className={role === 'parent' ? 'role-option selected' : 'role-option'} aria-pressed={role === 'parent'} onClick={() => setRole('parent')}><UserRound size={17} /><span><b>I’m a parent</b><small>Looking for childcare</small></span></button><button type="button" className={role === 'provider' ? 'role-option selected' : 'role-option'} aria-pressed={role === 'provider'} onClick={() => setRole('provider')}><UsersRound size={17} /><span><b>I’m a provider</b><small>Offering childcare</small></span></button></div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>{role === 'provider' ? 'Your name' : 'Parent or guardian name'}<input name="name" required minLength="2" maxLength="100" autoComplete="name" placeholder="e.g. Aanya Sharma" /></label>
          {role === 'provider' && <label>Centre or service name<input name="centerName" required minLength="2" maxLength="120" placeholder="Your childcare centre" /></label>}
          <label>Email address<input type="email" name="email" required maxLength="254" autoComplete="email" placeholder="you@example.com" /></label>
          <label>Phone number<input type="tel" name="phone" required autoComplete="tel" minLength="8" maxLength="20" pattern="\+?[0-9 ()-]{8,20}" placeholder="+91 98765 43210" /></label>
          <label>Create a password<span className="input-with-icon"><input type={showPassword ? 'text' : 'password'} name="password" required minLength="12" maxLength="128" autoComplete="new-password" placeholder="At least 12 characters" /><button className="password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          <label className="remember-check terms-check"><input type="checkbox" required /><span>I agree to the <Link to="/contact">terms and privacy note</Link>.</span></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-full" type="submit" disabled={loading}>{loading ? 'Creating account…' : `Create ${role} account`} {!loading && <span aria-hidden="true">↗</span>}</button>
          <p className="auth-demo-note">{role === 'provider' ? 'Provider accounts and new centres require admin verification before they can receive bookings.' : 'Your account and information will be stored securely in the connected Little Steps database.'}</p>
          <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
        </form>
      </div>
      <div className="auth-side"><div className="auth-side-image register-side-image"><img src="/images/garden-play.jpg" alt="Children playing outdoors in a sunlit preschool garden" /><div className="auth-quote"><span>✿</span><p>Every family’s journey is a little different.</p><small>Let’s find your next little step</small></div></div></div>
    </div>
  )
}
