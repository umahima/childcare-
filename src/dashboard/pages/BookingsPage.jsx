import { useMemo, useState } from 'react'
import { CalendarDays, Plus, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDashboard } from '../DashboardContext.jsx'
import DashPageHeading from '../components/DashPageHeading.jsx'
import BookingRow from '../components/BookingRow.jsx'
import { apiErrorMessage } from '../../api/http.js'

const filters = [
  { value: 'all', label: 'All bookings' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' },
]

export default function BookingsPage() {
  const { bookings, cancelBooking } = useDashboard()
  const [statusFilter, setStatusFilter] = useState('all')
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelError, setCancelError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const visibleBookings = useMemo(() => bookings
    .filter((booking) => statusFilter === 'all' || booking.status === statusFilter)
    .slice()
    .sort((a, b) => new Date(`${b.date}T${b.startTime}`) - new Date(`${a.date}T${a.startTime}`)), [bookings, statusFilter])

  async function confirmCancel() {
    if (!cancelTarget) return
    setCancelling(true)
    setCancelError('')
    try {
      await cancelBooking(cancelTarget.id)
      setCancelTarget(null)
    } catch (requestError) {
      setCancelError(apiErrorMessage(requestError, 'Could not cancel this booking.'))
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="dash-page">
      <DashPageHeading eyebrow="Your care plans, all in one place" title="My bookings" description="Review booking requests and provider responses. A pending request is not a confirmed booking." action={<Link className="dash-button" to="/dashboard/bookings/new"><Plus size={16} /> Create a booking</Link>} />
      <div className="dash-booking-notice"><ShieldCheck size={16} /><p><b>Booking status & payment</b><span>Confirmed means the provider accepted your request. Settle confirmed bookings securely via UPI, Card, or Net Banking in Payments & Billing.</span></p></div>
      <div className="dash-booking-status-tabs" role="tablist" aria-label="Filter bookings by status">{filters.map((filter) => {
        const count = filter.value === 'all' ? bookings.length : bookings.filter((booking) => booking.status === filter.value).length
        return <button key={filter.value} type="button" role="tab" aria-selected={statusFilter === filter.value} className={statusFilter === filter.value ? 'active' : ''} onClick={() => setStatusFilter(filter.value)}>{filter.label}<span>{count}</span></button>
      })}</div>
      <section className="dash-panel dash-bookings-list"><div className="dash-bookings-list-heading"><div><h2>{statusFilter === 'all' ? 'All bookings' : `${filters.find((filter) => filter.value === statusFilter)?.label} bookings`}</h2><p>{visibleBookings.length} {visibleBookings.length === 1 ? 'booking' : 'bookings'}</p></div><span className="dash-bookings-list-icon"><CalendarDays size={17} /></span></div>
        {visibleBookings.length ? <div className="dash-booking-rows">{visibleBookings.map((booking) => <BookingRow key={booking.id} booking={booking} onCancel={setCancelTarget} />)}</div> : <div className="dash-inline-empty"><CalendarDays size={20} /><p>No {statusFilter} bookings.</p>{statusFilter === 'all' && <Link to="/dashboard/bookings/new">Create a request</Link>}</div>}
      </section>
      <div className="dash-bookings-footnote"><ShieldCheck size={14} /><span>Cancellation updates the booking and releases reserved capacity. Refund processing and digital tax invoices are available in Payments & Billing.</span></div>
      {cancelTarget && <div className="dash-modal-backdrop" role="presentation"><section className="dash-modal dash-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-title"><span className="dash-confirm-icon"><CalendarDays size={19} /></span><h2 id="cancel-title">Cancel this request?</h2><p>{cancelTarget.centerName} · {cancelTarget.childName} · {cancelTarget.date}.</p>{cancelError && <p className="dash-form-error" role="alert">{cancelError}</p>}<div className="dash-form-actions"><button type="button" className="dash-button dash-button-outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>Keep request</button><button type="button" className="dash-button dash-button-danger" onClick={confirmCancel} disabled={cancelling}>{cancelling ? 'Cancelling…' : 'Cancel request'}</button></div><small>The provider will see the updated status. No payment or refund is processed.</small></section></div>}
    </div>
  )
}
