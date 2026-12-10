const statusNames = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  confirmed: 'Confirmed',
  completed: 'Completed',
  estimated: 'Estimated',
}

export default function ProviderStatus({ status, demo = false }) {
  const label = statusNames[status] || status
  return <span className={`provider-status provider-status-${status}`}>{demo ? 'Demo · ' : ''}{label}</span>
}
