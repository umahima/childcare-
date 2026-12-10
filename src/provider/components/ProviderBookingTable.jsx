import { Check, Clock3, X } from 'lucide-react'
import ProviderStatus from './ProviderStatus.jsx'
import { formatProviderDate, formatProviderMoney, formatProviderTime } from '../providerUtils.js'

export default function ProviderBookingTable({ bookings, onUpdate, showActions = true }) {
  if (!bookings.length) {
    return <div className="provider-empty-state"><Clock3 size={22} /><b>No bookings match</b><span>Try another search or status filter.</span></div>
  }

  return (
    <div className="provider-table-wrap">
      <table className="provider-table">
        <thead><tr><th>Family</th><th>Care date & time</th><th>Plan</th><th>Amount</th><th>Status</th>{showActions && <th>Action</th>}</tr></thead>
        <tbody>
          {bookings.map((booking) => (
            <tr key={booking.id}>
              <td><b>{booking.parent}</b><small>{booking.child} · {booking.service}</small></td>
              <td><b>{formatProviderDate(booking.date, { day: 'numeric', month: 'short' })}</b><small>{formatProviderTime(booking.start)}–{formatProviderTime(booking.end)}</small></td>
              <td>{booking.plan}</td>
              <td className="provider-table-amount">{formatProviderMoney(booking.amount)}</td>
              <td><ProviderStatus status={booking.status} /></td>
              {showActions && <td>{booking.status === 'pending' ? <div className="provider-row-actions"><button type="button" className="provider-row-action provider-action-accept" aria-label={`Accept request for ${booking.parent}`} onClick={() => onUpdate(booking.id, 'confirmed')}><Check size={13} /> Accept</button><button type="button" className="provider-row-action provider-action-reject" aria-label={`Reject request for ${booking.parent}`} onClick={() => onUpdate(booking.id, 'rejected')}><X size={13} /> Reject</button></div> : <span className="provider-table-muted">—</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
