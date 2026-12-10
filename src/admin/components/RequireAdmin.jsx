import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../auth/useAdminAuth.js'

export default function RequireAdmin() {
  const { admin, checking } = useAdminAuth()
  const location = useLocation()
  if (checking) return <div className="admin-auth-checking"><span className="admin-spinner" /> Checking admin session…</div>
  if (!admin || admin.role !== 'admin') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
