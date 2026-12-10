import { useMemo, useState } from 'react'
import { CheckCircle2, ClipboardList, Search } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderBookingTable from '../components/ProviderBookingTable.jsx'
import { useProvider } from '../useProvider.js'

const filters = ['all', 'pending', 'confirmed', 'rejected', 'completed']

export default function BookingRequests() {
  const { bookings, updateBookingStatus } = useProvider()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const visible = useMemo(() => bookings.filter((booking) => (filter === 'all' || booking.status === filter) && `${booking.parent} ${booking.child} ${booking.service}`.toLowerCase().includes(query.toLowerCase())), [bookings, filter, query])
  const pendingCount = bookings.filter((booking) => booking.status === 'pending').length

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="Families reaching out" title="Booking requests" description="Review booking requests and accept or decline them. Families receive a status notification." />
      <div className="provider-request-summary"><span><ClipboardList size={18} /></span><p><b>{pendingCount} pending {pendingCount === 1 ? 'request' : 'requests'}</b><small>Only verified providers and approved centres can receive these requests.</small></p><CheckCircle2 size={17} /></div>
      <div className="provider-toolbar provider-request-toolbar"><div className="provider-filter-tabs" role="group" aria-label="Filter booking requests">{filters.map((status) => <button key={status} type="button" className={filter === status ? 'provider-filter-active' : ''} onClick={() => setFilter(status)}>{status === 'all' ? 'All requests' : status[0].toUpperCase() + status.slice(1)}{status === 'pending' && <i>{pendingCount}</i>}</button>)}</div><label className="provider-search"><Search size={16} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search family or care type" aria-label="Search booking requests" /></label></div>
      <section className="provider-panel provider-request-panel"><div className="provider-panel-heading"><div><p className="provider-eyebrow">Request inbox</p><h2>{filter === 'all' ? 'All bookings' : `${filter[0].toUpperCase()}${filter.slice(1)} bookings`}</h2></div><span>{visible.length} shown</span></div><ProviderBookingTable bookings={visible} onUpdate={updateBookingStatus} /></section>
      <p className="provider-form-footnote">Accepted requests reserve capacity until cancelled or completed. Declined requests release reserved slots.</p>
    </div>
  )
}
