import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../auth/useAdminAuth.js'
import '../admin.css'

export default function AdminLoginPage() {
  const { admin, checking, login, authError, clearAuthError } = useAdminAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const from = location.state?.from
  const destination = typeof from === 'string' && from.startsWith('/admin') ? from : '/admin'
  if (checking) return <div className="admin-auth-checking"><span className="admin-spinner" /> Checking admin session…</div>
  if (admin) return <Navigate to={destination} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    clearAuthError()
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid administrator email address.')
      return
    }
    if (!password) {
      setError('Enter your administrator password.')
      return
    }
    setBusy(true)
    try {
      await login(email, password)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-visual">
        <Link className="admin-login-brand" to="/"><span className="admin-brand-mark"><span /></span><span><b>Little Steps</b><small>SMART CHILDCARE PLATFORM</small></span></Link>
        <div className="admin-login-art">
          <span className="admin-art-orb admin-art-orb-one" /><span className="admin-art-orb admin-art-orb-two" />
          <div className="admin-login-art-card"><span className="admin-art-icon"><ShieldCheck size={22} /></span><small>TRUSTED CARE STARTS WITH</small><h1>Thoughtful<br /><em>oversight.</em></h1><p>A calm, secure workspace for reviewing platform operations and sample records.</p><div className="admin-art-spark"><Sparkles size={16} /> Care with confidence</div></div>
        </div>
        <span className="admin-login-visual-foot">A little more peace of mind, every day.</span>
      </section>
      <section className="admin-login-side">
        <Link to="/" className="admin-login-back"><ArrowLeft size={15} /> Return to Little Steps</Link>
        <div className="admin-login-form-wrap">
          <span className="admin-login-lock"><LockKeyhole size={20} /></span>
          <p className="admin-eyebrow">AUTHORIZED ACCESS ONLY</p>
          <h2>Welcome back</h2>
          <p className="admin-login-subtitle">Sign in with an administrator account provisioned by your platform team.</p>
          {(error || authError) && <div className="admin-login-error" role="alert">{error || authError}</div>}
          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="admin-email">Administrator email</label>
            <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" required />
            <label htmlFor="admin-password">Password</label>
            <div className="admin-password-field"><input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            <button type="submit" className="admin-login-submit" disabled={busy}>{busy ? <><span className="admin-spinner admin-spinner-light" /> Verifying access…</> : <><ShieldCheck size={17} /> Secure sign in</>}</button>
          </form>
          <div className="admin-login-notice"><ShieldCheck size={15} /><span>Admin access is verified by the server. There are no default credentials or public admin sign-ups.</span></div>
        </div>
        <footer className="admin-login-footer">Protected admin workspace <span>·</span> Demo dataset only</footer>
      </section>
    </main>
  )
}
