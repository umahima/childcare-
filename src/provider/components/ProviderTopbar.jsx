import { Bell, Menu, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useProvider } from '../useProvider.js'

const titles = [
  ['/provider/registration', 'Business profile'],
  ['/provider/center', 'Centre management'],
  ['/provider/cctv', 'CCTV management'],
  ['/provider/caregivers', 'Caregivers'],
  ['/provider/availability', 'Availability & capacity'],
  ['/provider/pricing', 'Pricing'],
  ['/provider/requests', 'Booking requests'],
  ['/provider/schedule', 'Booking schedule'],
  ['/provider/earnings', 'Earnings'],
  ['/provider/analytics', 'Analytics'],
]

export default function ProviderTopbar({ onMenuClick }) {
  const { pathname } = useLocation()
  const { provider, bookings } = useProvider()
  const title = titles.find(([path]) => pathname.startsWith(path))?.[1] || 'Overview'
  const pendingCount = bookings.filter((booking) => booking.status === 'pending').length

  return (
    <header className="provider-topbar">
      <button className="provider-menu-toggle" type="button" aria-label="Open provider menu" onClick={onMenuClick}><Menu size={19} /></button>
      <div className="provider-breadcrumb"><span>Provider studio</span><b>/</b><strong>{title}</strong></div>
      <div className="provider-top-actions">
        <Link to="/provider/requests" className="provider-top-search"><Search size={15} /><span>Review requests</span></Link>
        <Link to="/provider/requests" className="provider-top-icon" aria-label={`${pendingCount} pending booking requests`}><Bell size={17} />{pendingCount > 0 && <i>{pendingCount}</i>}</Link>
        <Link to="/provider/registration" className="provider-top-user"><span>{provider.ownerName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><b>{provider.ownerName.split(' ')[0]}</b></Link>
      </div>
    </header>
  )
}
