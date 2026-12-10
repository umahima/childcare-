import { useMemo, useState } from 'react'
import { Search, UserRound } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

export default function ParentsPage() {
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [viewing, setViewing] = useState(null)
  const action = useAdminAction()
  const rows = useMemo(() => data.parents.filter((parent) => {
    const matchesQuery = `${parent.name} ${parent.email} ${parent.city}`.toLowerCase().includes(query.toLowerCase())
    return matchesQuery && (filter === 'all' || parent.status === filter)
  }), [data.parents, filter, query])
  const nextStatus = selected?.status === 'active' ? 'suspended' : 'active'

  async function updateStatus() {
    if (!selected) return
    const success = await action.run(`/records/users/${selected.id}/status`, { method: 'PATCH', body: { status: nextStatus === 'suspended' ? 'disabled' : 'active' } }, `Account marked ${nextStatus}.`)
    if (success) {
      setSelected(null)
      setViewing(null)
    }
  }

  return (
    <>
      <AdminPageHeading eyebrow="ACCOUNT MANAGEMENT" title="Parents" description="Search parent accounts and manage live platform access." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or city" aria-label="Search parents" /></label><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter parent status"><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select><span className="admin-count-label">{rows.length} sample accounts</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PARENT</th><th>CITY</th><th>JOINED</th><th>BOOKINGS</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>
          {rows.map((parent) => <tr key={parent.id}><td><button className="admin-table-primary admin-table-view" type="button" onClick={() => setViewing(parent)}>{parent.name}</button><span className="admin-table-secondary">{parent.email}</span></td><td>{parent.city}</td><td>{formatAdminDate(parent.joinedAt)}</td><td>{parent.bookings}</td><td><AdminStatusBadge status={parent.status} /></td><td><button className="admin-button admin-button-outline admin-button-compact" type="button" onClick={() => { action.clearFeedback(); setSelected(parent) }}>{parent.status === 'active' ? 'Suspend' : 'Activate'}</button></td></tr>)}
          {!rows.length && <tr><td className="admin-table-empty" colSpan="6"><UserRound size={17} /> No sample parent accounts match this search.</td></tr>}
        </tbody></table></div>
      </div>
      {viewing && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null) }}><section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="parent-view-title"><button className="admin-dialog-close" type="button" aria-label="Close parent details" onClick={() => setViewing(null)}>×</button><span className="admin-dialog-icon"><UserRound size={18} /></span><h2 id="parent-view-title">{viewing.name}</h2><p>Parent account · isolated sample record</p><div className="admin-document-meta"><span>Email <b>{viewing.email}</b></span><span>City <b>{viewing.city}</b></span><span>Joined <b>{formatAdminDate(viewing.joinedAt)}</b></span><span>Sample bookings <b>{viewing.bookings}</b></span><span>Account status <b><AdminStatusBadge status={viewing.status} /></b></span></div><div className="admin-dialog-actions"><button className={`admin-button${viewing.status === 'active' ? ' admin-button-danger' : ''}`} type="button" onClick={() => setSelected(viewing)}>{viewing.status === 'active' ? 'Suspend sample account' : 'Activate sample account'}</button><button className="admin-button admin-button-outline" type="button" onClick={() => setViewing(null)}>Close</button></div></section></div>}
      <AdminConfirmDialog open={Boolean(selected)} title={`${nextStatus === 'suspended' ? 'Suspend' : 'Activate'} account?`} description={`This changes ${selected?.name || 'the selected parent'}’s live account access.`} confirmLabel={`Confirm ${nextStatus}`} danger={nextStatus === 'suspended'} busy={action.busy} error={action.error} onCancel={() => setSelected(null)} onConfirm={updateStatus} />
    </>
  )
}
