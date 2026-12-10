import { Menu, RefreshCw, ShieldCheck } from 'lucide-react'

export default function AdminTopbar({ admin, onMenuClick, onRefresh, refreshing }) {
  const initials = admin?.email?.slice(0, 1).toUpperCase() || 'A'
  return (
    <header className="admin-topbar">
      <button className="admin-menu-toggle" type="button" aria-label="Open navigation" onClick={onMenuClick}><Menu size={20} /></button>
      <div className="admin-topbar-title"><span>Little Steps</span><i>/</i><b>Admin console</b></div>
      <div className="admin-topbar-actions">
        <span className="admin-security-chip"><ShieldCheck size={14} /> Secure session</span>
        <button className="admin-topbar-refresh" type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh dashboard data" title="Refresh dashboard data">
          <RefreshCw size={15} className={refreshing ? 'is-spinning' : ''} /><span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
        </button>
        <div className="admin-account-avatar">{initials}</div>
        <div className="admin-account-copy"><b>Administrator</b><span>{admin?.email}</span></div>
      </div>
    </header>
  )
}
