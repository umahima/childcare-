import { useMemo, useState } from 'react'
import { MessageSquareWarning, Search } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

const complaintStatuses = ['open', 'investigating', 'resolved', 'dismissed']

export default function DisputesPage() {
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const action = useAdminAction()
  const rows = useMemo(() => data.disputes.filter((item) => (
    `${item.parent} ${item.provider} ${item.subject} ${item.bookingId}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'all' || item.status === filter)
  )), [data.disputes, filter, query])

  async function saveStatus() {
    if (!selected) return
    if (selected.status === 'resolved' && selected.resolution.trim().length < 5) {
      action.setError('Add a short resolution note before closing a complaint.')
      return
    }
    const success = await action.run(`/records/complaints/${selected.dispute.id}`, { method: 'PATCH', body: { status: selected.status, resolution: selected.resolution.trim() } }, `Complaint marked ${selected.status}.`)
    if (success) setSelected(null)
  }

  return (
    <>
      <AdminPageHeading eyebrow="DISPUTES & COMPLAINTS" title="Family support cases" description="Track complaints, update their status and record resolutions." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search case, family or booking" aria-label="Search complaints" /></label><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter complaint status"><option value="all">All statuses</option>{complaintStatuses.map((status) => <option value={status} key={status}>{status}</option>)}</select><span className="admin-count-label">{rows.length} sample cases</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>CASE</th><th>FAMILY / PROVIDER</th><th>BOOKING</th><th>OPENED</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>
          {rows.map((item) => <tr key={item.id}><td><span className="admin-table-primary">{item.subject}</span><span className="admin-table-secondary">{item.details}</span></td><td>{item.parent}<span className="admin-table-secondary">{item.provider}</span></td><td>{item.bookingId}</td><td>{formatAdminDate(item.createdAt)}</td><td><AdminStatusBadge status={item.status} /></td><td><button className="admin-button admin-button-outline admin-button-compact" type="button" onClick={() => { action.clearFeedback(); setSelected({ dispute: item, status: item.status, resolution: item.resolution || '' }) }}>Review</button></td></tr>)}
          {!rows.length && <tr><td className="admin-table-empty" colSpan="6"><MessageSquareWarning size={17} /> No matching sample complaints.</td></tr>}
        </tbody></table></div>
      </div>
      <AdminConfirmDialog open={Boolean(selected)} title="Update complaint" description={`${selected?.dispute.subject || 'Complaint'} · ${selected?.dispute.parent || ''}. This action updates the live complaint record.`} confirmLabel="Confirm update" busy={action.busy} error={action.error} onCancel={() => setSelected(null)} onConfirm={saveStatus}>
        <div className="admin-form-field"><label htmlFor="complaint-status">Case status</label><select id="complaint-status" value={selected?.status || 'open'} onChange={(event) => setSelected((current) => ({ ...current, status: event.target.value }))}>{complaintStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
        <div className="admin-form-field"><label htmlFor="complaint-resolution">Resolution / case note{selected?.status === 'resolved' ? ' (required)' : ''}</label><textarea id="complaint-resolution" value={selected?.resolution || ''} onChange={(event) => setSelected((current) => ({ ...current, resolution: event.target.value }))} placeholder="Record the sample follow-up or outcome…" maxLength={1000} /></div>
      </AdminConfirmDialog>
    </>
  )
}
