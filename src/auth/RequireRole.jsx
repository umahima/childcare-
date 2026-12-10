import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth.js'

export default function RequireRole({ role }) {
  const { user, loading, sessionError, refreshUser } = useAuth()
  const location = useLocation()

  if (loading) return <div className="auth-route-state" role="status">Checking your sign-in…</div>
  if (sessionError) {
    return (
      <div className="auth-route-state">
        <p>{sessionError}</p>
        <button type="button" className="button" onClick={() => refreshUser().catch(() => {})}>Try again</button>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (user.role !== role) return <Navigate to={user.role === 'provider' ? '/provider' : '/dashboard'} replace />
  return <Outlet />
}
