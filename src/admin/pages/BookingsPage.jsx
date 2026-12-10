import { useMemo, useState } from 'react'
import { ClipboardList, Search } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminCurrency, formatAdminDate } from '../adminUtils.js'

const bookingStatuses = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed']

export default function BookingsPage() {
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selection, setSelection] = useState(null)
  const action = useAdminAction()
  const rows = useMemo(() => data.bookings.filter((booking) => (
    `${booking.parent} ${booking.provider} ${booking.center} ${booking.city} ${booking.service}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'all' || booking.status === filter)
  )), [data.bookings, filter, query])

  async function saveStatus() {
    if (!selection) return
    const success = await action.run(`/records/bookings/${selection.booking.id}/status`, { method: 'PATCH', body: { status: selection.status } }, `Booking status set to ${selection.status}.`)
    if (success) setSelection(null)
  }

  return (
    <>
      <AdminPageHeading eyebrow="BOOKING MONITORING" title="Booking records" description="Monitor live bookings and mark eligible requests cancelled or completed." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search parent, provider, center or service" aria-label="Search bookings" /></label><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter booking status"><option value="all">All statuses</option>{bookingStatuses.map((status) => <option value={status} key={status}>{status}</option>)}</select><span className="admin-count-label">{rows.length} sample bookings</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>BOOKING / FAMILY</th><th>CENTER / CITY</th><th>SERVICE DATE</th><th>SERVICE</th><th>DEMO AMOUNT</th><th>STATUS</th><th>UPDATE</th></tr></thead><tbody>
          {rows.map((booking) => <tr key={booking.id}><td><span className="admin-table-primary">{booking.id}</span><span className="admin-table-secondary">{booking.parent} · {booking.provider}</span></td><td>{booking.center}<span className="admin-table-secondary">{booking.city}</span></td><td>{formatAdminDate(booking.careDate)}</td><td>{booking.service}</td><td>{formatAdminCurrency(booking.amount)}</td><td><AdminStatusBadge status={booking.status} /></td><td><button className="admin-button admin-button-outline admin-button-compact" type="button" onClick={() => { action.clearFeedback(); setSelection({ booking, status: booking.status }) }}>Update</button></td></tr>)}
          {!rows.length && <tr><td className="admin-table-empty" colSpan="7"><ClipboardList size={17} /> No matching sample bookings.</td></tr>}
        </tbody></table></div>
      </div>
      {selection && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !action.busy) setSelection(null) }}><section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-status-title"><button className="admin-dialog-close" type="button" aria-label="Close dialog" disabled={action.busy} onClick={() => setSelection(null)}>×</button><span className="admin-dialog-icon"><ClipboardList size={19} /></span><h2 id="booking-status-title">Update booking</h2><p>{selection.booking.id} · {selection.booking.parent} · {selection.booking.center}</p><div className="admin-form-field"><label htmlFor="booking-status">New booking status</label><select id="booking-status" value={selection.status} onChange={(event) => setSelection((current) => ({ ...current, status: event.target.value }))}>{['cancelled', 'completed'].map((status) => <option key={status} value={status}>{status}</option>)}</select></div>{action.error && <p className="admin-dialog-error" role="alert">{action.error}</p>}<div className="admin-dialog-actions"><button className="admin-button admin-button-outline" type="button" disabled={action.busy} onClick={() => setSelection(null)}>Cancel</button><button className="admin-button" type="button" disabled={action.busy || selection.status === selection.booking.status} onClick={saveStatus}>{action.busy ? 'Saving…' : 'Confirm update'}</button></div></section></div>}
    </>
  )
}
