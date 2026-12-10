import { Link, NavLink } from 'react-router-dom'
import {
  Bell,
  CalendarDays,
  Camera,
  ChevronLeft,
  CircleHelp,
  CreditCard,
  Heart,
  LayoutDashboard,
  LogOut,
  Receipt,
  Search,
  Star,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'
import { initials } from '../dashboardUtils.js'

const groups = [
  {
    label: 'Workspace',
    links: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/bookings', label: 'My bookings', icon: CalendarDays },
      { to: '/dashboard/centers', label: 'Find a centre', icon: Search },
      { to: '/dashboard/cctv', label: 'CCTV & safety', icon: Camera },
      { to: '/dashboard/children', label: 'My children', icon: UsersRound },
    ],
  },
  {
    label: 'Your account',
    links: [
      { to: '/dashboard/profile', label: 'My profile', icon: UserRound },
      { to: '/dashboard/payments', label: 'Payments & billing', icon: CreditCard },
      { to: '/dashboard/subscriptions', label: 'Subscriptions', icon: Receipt },
      { to: '/dashboard/reviews', label: 'Reviews & ratings', icon: Star },
      { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, notification: true },
    ],
  },
]

export default function DashboardSidebar({ open, onClose, unreadCount, profile }) {
  return (
    <>
      {open && <button className="dash-mobile-scrim" type="button" aria-label="Close dashboard menu" onClick={onClose} />}
      <aside className={`dash-sidebar${open ? ' dash-sidebar-open' : ''}`}>
        <div className="dash-brand-row">
          <Link className="dash-brand" to="/dashboard" onClick={onClose}>
            <span className="dash-brand-mark"><Heart size={16} fill="currentColor" /></span>
            <span>little steps<small>parent space</small></span>
          </Link>
          <button className="dash-sidebar-close" type="button" aria-label="Close menu" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="dash-profile-chip">
          <span className="dash-avatar">{initials(profile.name)}</span>
          <span><b>{profile.name}</b><small>Parent account</small></span>
          <ChevronLeft size={15} className="dash-profile-chevron" />
        </div>
        <nav className="dash-nav" aria-label="Parent dashboard navigation">
          {groups.map((group) => (
            <div className="dash-nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.links.map(({ to, label, icon: Icon, end, notification }) => (
                <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `dash-nav-link${isActive ? ' dash-nav-link-active' : ''}`}>
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                  {notification && unreadCount > 0 && <span className="dash-nav-count">{unreadCount}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="dash-sidebar-bottom">
          <Link className="dash-nav-link" to="/contact" onClick={onClose}><CircleHelp size={17} /><span>Help & support</span></Link>
          <Link className="dash-nav-link dash-back-site" to="/" onClick={onClose}><LogOut size={17} /><span>Back to website</span></Link>
          <div className="dash-sidebar-note"><span>✿</span><p>A little more ease,<br />one step at a time.</p></div>
          <small className="dash-sidebar-version">Little Steps · Parent workspace</small>
        </div>
      </aside>
    </>
  )
}
