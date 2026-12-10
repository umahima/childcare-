import { NavLink, Link } from 'react-router-dom'
import {
  Activity, BadgeCheck, Bell, CalendarDays, CalendarRange, Camera, ChartNoAxesCombined,
  ChevronDown, CircleHelp, ClipboardList, CreditCard, Heart, IndianRupee,
  LayoutDashboard, LogOut, Menu, Settings2, UsersRound, X,
} from 'lucide-react'

const navigation = [
  { label: 'Overview', to: '/provider', icon: LayoutDashboard, end: true },
  { label: 'Business profile', to: '/provider/registration', icon: BadgeCheck },
  { label: 'Centre management', to: '/provider/center', icon: Settings2 },
  { label: 'CCTV management', to: '/provider/cctv', icon: Camera },
  { label: 'Caregivers', to: '/provider/caregivers', icon: UsersRound },
  { label: 'Availability & capacity', to: '/provider/availability', icon: CalendarRange },
  { label: 'Pricing', to: '/provider/pricing', icon: IndianRupee },
  { label: 'Booking requests', to: '/provider/requests', icon: ClipboardList },
  { label: 'Booking schedule', to: '/provider/schedule', icon: CalendarDays },
  { label: 'Earnings', to: '/provider/earnings', icon: CreditCard },
  { label: 'Analytics', to: '/provider/analytics', icon: ChartNoAxesCombined },
]

export default function ProviderSidebar({ open, onClose, provider }) {
  return (
    <>
      {open && <button className="provider-scrim" type="button" aria-label="Close provider menu" onClick={onClose} />}
      <aside className={`provider-sidebar${open ? ' provider-sidebar-open' : ''}`}>
        <div className="provider-brand-row">
          <Link className="provider-brand" to="/provider" onClick={onClose}>
            <span className="provider-brand-mark"><Heart size={16} fill="currentColor" /></span>
            <span>little steps<small>provider studio</small></span>
          </Link>
          <button className="provider-sidebar-close" type="button" aria-label="Close menu" onClick={onClose}><X size={18} /></button>
        </div>
        <Link className="provider-profile-chip" to="/provider/registration" onClick={onClose}>
          <span className="provider-avatar">{provider.ownerName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
          <span><b>{provider.centerName}</b><small>Provider account</small></span>
          <ChevronDown size={14} />
        </Link>
        <nav className="provider-nav" aria-label="Provider dashboard navigation">
          <p>Manage your centre</p>
          {navigation.map(({ label, to, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `provider-nav-link${isActive ? ' provider-nav-active' : ''}`}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="provider-sidebar-bottom">
          <Link className="provider-nav-link" to="/contact" onClick={onClose}><CircleHelp size={17} /><span>Help & support</span></Link>
          <Link className="provider-nav-link" to="/" onClick={onClose}><LogOut size={17} /><span>Back to website</span></Link>
          <div className="provider-sidebar-note"><Activity size={16} /><span>Care that grows<br />one little step at a time.</span></div>
          <small>Little Steps · Provider workspace</small>
        </div>
      </aside>
    </>
  )
}
