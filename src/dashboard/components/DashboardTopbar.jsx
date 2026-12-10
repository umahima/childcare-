import { Bell, LogOut, Menu, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { initials } from '../dashboardUtils.js'

const titles = [
  ['/dashboard/profile', 'My profile'],
  ['/dashboard/children', 'My children'],
  ['/dashboard/centers', 'Find a centre'],
  ['/dashboard/cctv', 'CCTV & safety'],
  ['/dashboard/bookings/new', 'Create booking'],
  ['/dashboard/bookings', 'My bookings'],
  ['/dashboard/subscriptions', 'Subscriptions'],
  ['/dashboard/notifications', 'Notifications'],
  ['/dashboard/reviews', 'Reviews & ratings'],
]

export default function DashboardTopbar({ profile, onMenuClick, unreadCount, onLogout }) {
  const { pathname } = useLocation()
  const title = pathname.includes('/centers/') ? 'Centre details'
    : titles.find(([path]) => pathname.startsWith(path))?.[1] || 'Overview'

  return (
    <header className="dash-topbar">
      <button className="dash-menu-toggle" type="button" aria-label="Open dashboard menu" onClick={onMenuClick}><Menu size={20} /></button>
      <div className="dash-breadcrumb"><span>Parent space</span><b>/</b><strong>{title}</strong></div>
      <div className="dash-topbar-actions">
        <Link className="dash-search-shortcut" to="/dashboard/centers"><Search size={16} /><span>Find care</span></Link>
        <Link className="dash-icon-button" to="/dashboard/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}>
          <Bell size={18} />{unreadCount > 0 && <i />}
        </Link>
        <span className="dash-top-user"><span className="dash-avatar dash-avatar-small">{initials(profile.name)}</span><span className="dash-top-user-name">{profile.name}</span></span>
        <button className="dash-icon-button" type="button" aria-label="Sign out" title="Sign out" onClick={onLogout}><LogOut size={17} /></button>
      </div>
    </header>
  )
}
