import { CalendarDays, Clock3, CreditCard, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, formatTime } from '../dashboardUtils.js'
import StatusPill from './StatusPill.jsx'

export default function BookingRow({ booking, onCancel, onReview }) {
  const timeLabel = booking.startTime && booking.endTime
    ? `${formatTime(booking.startTime)}–${formatTime(booking.endTime)}`
    : booking.plan === 'Monthly'
      ? `${formatDate(booking.date)}–${formatDate(booking.endDate)}`
      : 'Center operating hours'

  const isPaid = booking.paymentStatus === 'paid'

  return (
    <article className="dash-booking-row">
      <div className="dash-booking-date"><span>{formatDate(booking.date, { month: 'short' })}</span><b>{new Date(`${booking.date}T00:00:00`).getDate()}</b><small>{new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</small></div>
      <div className="dash-booking-main">
        <div className="dash-booking-title">
          <Link to={`/dashboard/centers/${booking.centerId}`}>{booking.centerName}</Link>
          <StatusPill status={booking.status} />
          {isPaid ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#e6f4ea', color: '#137333', fontWeight: 600 }}>
              ✓ Paid
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#fef7e0', color: '#b06000', fontWeight: 600 }}>
              Unpaid
            </span>
          )}
        </div>
        <p><span><CalendarDays size={13} /> {formatDate(booking.date)}</span><span><Clock3 size={13} /> {timeLabel}</span>{booking.amount ? <span>• ₹{booking.amount.toLocaleString('en-IN')}</span> : null}</p>
        <p><span><MapPin size={13} /> {booking.childName}</span><span>{booking.service} · {booking.plan} care</span></p>
      </div>
      <div className="dash-booking-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        {!isPaid && ['pending', 'confirmed'].includes(booking.status) && (
          <Link
            to={`/dashboard/payments?bookingId=${booking.id}`}
            className="dash-button"
            style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', textDecoration: 'none' }}
          >
            <CreditCard size={13} /> Pay ₹{booking.amount?.toLocaleString('en-IN')}
          </Link>
        )}
        {['pending', 'confirmed'].includes(booking.status) && <button type="button" className="dash-text-action dash-cancel-action" onClick={() => onCancel(booking)}>Cancel</button>}
        {booking.status === 'completed' && onReview && <button type="button" className="dash-text-action" onClick={() => onReview(booking)}>Leave a review</button>}
      </div>
    </article>
  )
}
