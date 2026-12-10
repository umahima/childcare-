const labels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  completed: 'Completed',
  active: 'Active',
  expired: 'Expired',
  ending: 'Ending soon',
}

export default function StatusPill({ status, prefix = true }) {
  return <span className={`dash-status dash-status-${status}`}>{prefix ? 'Demo · ' : ''}{labels[status] || status}</span>
}
