const statusNames = {
  active: 'Active',
  suspended: 'Suspended',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
  clear: 'Clear',
  review: 'Review',
  published: 'Published',
  draft: 'Draft',
  unsubmitted: 'Not Submitted',
}

export default function AdminStatusBadge({ status, demo = true }) {
  const label = statusNames[status] || status
  return <span className={`admin-status admin-status-${status}`}>{demo ? 'Demo · ' : ''}{label}</span>
}
