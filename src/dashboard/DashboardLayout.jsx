import { useState } from 'react'
import { Outlet, Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, CircleHelp, Info } from 'lucide-react'
import { useDashboard } from './DashboardContext.jsx'
import DashboardSidebar from './components/DashboardSidebar.jsx'
import DashboardTopbar from './components/DashboardTopbar.jsx'
import { useAuth } from '../auth/useAuth.js'
import './dashboard.css'

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { profile, notifications, loading, error, refresh } = useDashboard()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')
  const unreadCount = notifications.filter((notification) => !notification.read).length

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (requestError) {
      setLogoutError(requestError.response?.data?.error || 'Could not sign out. Please try again.')
    }
  }

  if (loading) return <div className="auth-route-state" role="status">Loading your parent workspace…</div>
  if (error) return <div className="auth-route-state"><p>{error}</p><button type="button" className="button" onClick={() => refresh()}>Try again</button></div>

  return (
    <div className="dashboard-shell">
      <DashboardSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        unreadCount={unreadCount}
        profile={profile}
      />
      <div className="dashboard-main">
        <DashboardTopbar profile={profile} unreadCount={unreadCount} onMenuClick={() => setSidebarOpen(true)} onLogout={handleLogout} />
        <div className="dash-demo-banner"><Info size={15} /><p><b>Live account workspace</b><span> Profile, children, booking requests, payments & billing, and approved center listings are connected.</span></p><Link to="/">Back to site <ArrowUpRight size={13} /></Link></div>
        <main className="dash-content">{logoutError && <p className="dash-form-error" role="alert">{logoutError}</p>}<Outlet /></main>
        <footer className="dash-footer"><span>Little Steps Parent Space</span><span>Live account · Secure payments connected</span><Link to="/contact"><CircleHelp size={13} /> Need a hand?</Link></footer>
      </div>
    </div>
  )
}
