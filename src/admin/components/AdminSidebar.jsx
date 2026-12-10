import { useState } from 'react'
import {
  Baby,
  BookOpenText,
  Building2,
  Camera,
  ChartNoAxesCombined,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Star,
  ShieldCheck,
  Tags,
  UserRoundCheck,
  Users,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const sections = [
  {
    label: 'WORKSPACE',
    links: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/parents', label: 'Parents', icon: Users },
      { to: '/admin/providers', label: 'Provider applications', icon: UserRoundCheck, countKey: 'providers' },
      { to: '/admin/centers', label: 'Center verification', icon: Building2, countKey: 'centers' },
      { to: '/admin/cctv', label: 'CCTV verification', icon: Camera, countKey: 'cctv' },
      { to: '/admin/caregivers', label: 'Caregiver verification', icon: Baby, countKey: 'caregivers' },
      { to: '/admin/documents', label: 'Documents', icon: FileCheck2 },
      { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
      { to: '/admin/disputes', label: 'Complaints', icon: MessageSquareWarning },
      { to: '/admin/reviews', label: 'Review moderation', icon: Star },
    ],
  },
  {
    label: 'PLATFORM',
    links: [
      { to: '/admin/categories', label: 'Service categories', icon: Tags },
      { to: '/admin/age-groups', label: 'Age groups', icon: Baby },
      { to: '/admin/content', label: 'Safety & content', icon: BookOpenText },
      { to: '/admin/reports', label: 'Reports & analytics', icon: ChartNoAxesCombined },
    ],
  },
]

export default function AdminSidebar({ open, onClose, data, onLogout }) {
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    try {
      await onLogout()
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <>
      {open && <button className="admin-sidebar-scrim" type="button" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`admin-sidebar${open ? ' is-open' : ''}`}>
        <div className="admin-brand">
          <span className="admin-brand-mark"><Baby size={19} strokeWidth={2.2} /></span>
          <span className="admin-brand-type"><b>Little Steps</b><small>PLATFORM ADMIN</small></span>
          <button className="admin-sidebar-close" type="button" aria-label="Close navigation" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="admin-sidebar-label">ADMIN CONSOLE</div>
        <nav className="admin-navigation" aria-label="Admin navigation">
          {sections.map((section) => (
            <div className="admin-nav-section" key={section.label}>
              <p>{section.label}</p>
              {section.links.map(({ to, label, icon: Icon, end, countKey }) => {
                const pending = countKey ? (data?.[countKey] || []).filter((item) => (item.verificationStatus || item.status) === 'pending').length : 0
                return (
                  <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}>
                    <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{pending > 0 && <i>{pending}</i>}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          {logoutError && <p className="admin-sidebar-error" role="alert">{logoutError}</p>}
          <button type="button" className="admin-nav-link admin-logout" onClick={handleLogout}><LogOut size={17} /><span>Sign out</span></button>
          <div className="admin-sidebar-footnote"><ShieldCheck size={14} /><span>Server-protected admin access</span></div>
        </div>
      </aside>
    </>
  )
}
