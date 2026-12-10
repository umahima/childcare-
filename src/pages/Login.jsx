import { useEffect, useState } from 'react'
import { Eye, EyeOff, Heart, LockKeyhole, Mail } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useNotice } from '../context/NoticeContext.jsx'
import { apiErrorMessage } from '../api/http.js'
import { useAuth } from '../auth/useAuth.js'

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const showNotice = useNotice()
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedPath = location.state?.from?.pathname
  const destination = user
    ? requestedPath && requestedPath.startsWith(user.role === 'provider' ? '/provider' : '/dashboard')
      ? requestedPath
      : user.role === 'provider' ? '/provider' : '/dashboard'
    : ''

  useEffect(() => {
    if (destination) navigate(destination, { replace: true })
  }, [destination, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setError('')
    setLoading(true)
    const form = new FormData(event.currentTarget)
    try {
      await login({ email: form.get('email'), password: form.get('password') })
      showNotice('Signed in to your Little Steps account.')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Sign-in failed. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-intro"><span className="auth-heart"><Heart size={20} /></span><p className="eyebrow"><span /> Welcome back</p><h1>So glad<br />you’re <em>here.</em></h1><p>Log in to continue your Little Steps journey.</p></div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>Email address<span className="input-with-icon"><Mail size={17} /><input type="email" name="email" required autoComplete="email" placeholder="you@example.com" /></span></label>
          <label>Password<span className="input-with-icon"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} name="password" required autoComplete="current-password" placeholder="Your password" /><button className="password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          <p className="auth-switch"><Link to="/forgot-password">Forgot your password?</Link></p>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-full" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Log in'} {!loading && <span aria-hidden="true">↗</span>}</button>
          <p className="auth-demo-note">Use your parent or provider account. Admin access is provisioned separately.</p>
          <p className="auth-switch">New to Little Steps? <Link to="/register">Create an account</Link></p>
        </form>
      </div>
      <div className="auth-side"><div className="auth-side-image"><img src="/images/studio-play.jpg" alt="Children painting together in a bright daycare studio" /><div className="auth-quote"><span>“</span><p>A little more support can make a big difference.</p><small>A Little Steps thought</small></div></div></div>
    </div>
  )
}
