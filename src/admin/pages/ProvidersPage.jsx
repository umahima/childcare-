import { useMemo, useState } from 'react'
import { Search, UserRoundCheck } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

export default function ProvidersPage() {
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [decision, setDecision] = useState('')
  const [feedback, setFeedback] = useState('')
  const action = useAdminAction()
  const rows = useMemo(() => data.providers.filter((item) => (
    `${item.owner} ${item.email} ${item.centerName} ${item.city}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'all' || item.status === filter)
  )), [data.providers, filter, query])

  function openDecision(provider, nextDecision) {
    action.clearFeedback()
    setSelected(provider)
    setDecision(nextDecision)
    setFeedback('')
  }

  async function submitDecision() {
    if (!selected) return
    if (decision === 'rejected' && feedback.trim().length < 5) {
      action.setError?.('Add a short reason before rejecting this sample application.')
      return
    }
    const success = await action.run(`/records/providers/${selected.id}/decision`, { method: 'PATCH', body: { decision, feedback: feedback.trim() } }, `Provider application ${decision}.`)
    if (success) {
      setSelected(null)
      setViewing(null)
    }
  }

  return (
    <>
      <AdminPageHeading eyebrow="PROVIDER MANAGEMENT" title="Provider applications" description="Review provider applications and record verification decisions with a reason when rejecting." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search owner, center or city" aria-label="Search provider applications" /></label><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter provider status"><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select><span className="admin-count-label">{rows.length} applications</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PROVIDER / CENTER</th><th>CITY</th><th>SUBMITTED</th><th>DOCUMENTS</th><th>STATUS</th><th>DECISION</th></tr></thead><tbody>
          {rows.map((provider) => <tr key={provider.id}><td><button className="admin-table-primary admin-table-view" type="button" onClick={() => setViewing(provider)}>{provider.centerName}</button><span className="admin-table-secondary">{provider.owner} · {provider.email}</span></td><td>{provider.city}</td><td>{formatAdminDate(provider.submittedAt)}</td><td>{provider.documents.length} metadata records</td><td><AdminStatusBadge status={provider.status} /></td><td>{provider.status === 'pending' ? <div className="admin-inline-actions"><button className="admin-button admin-button-compact" type="button" onClick={() => openDecision(provider, 'approved')}>Approve</button><button className="admin-button admin-button-outline admin-button-compact" type="button" onClick={() => openDecision(provider, 'rejected')}>Reject</button></div> : <span className="admin-table-secondary">{provider.feedback || 'Reviewed'}</span>}</td></tr>)}
          {!rows.length && <tr><td className="admin-table-empty" colSpan="6"><UserRoundCheck size={17} /> No provider applications match this search.</td></tr>}
        </tbody></table></div>
      </div>
      {viewing && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null) }}><section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="provider-view-title"><button className="admin-dialog-close" type="button" aria-label="Close application details" onClick={() => setViewing(null)}>×</button><span className="admin-dialog-icon"><UserRoundCheck size={18} /></span><h2 id="provider-view-title">{viewing.centerName}</h2><p>Provider application · isolated sample record</p><div className="admin-document-meta"><span>Owner <b>{viewing.owner}</b></span><span>Email <b>{viewing.email}</b></span><span>City <b>{viewing.city}</b></span><span>Submitted <b>{formatAdminDate(viewing.submittedAt)}</b></span><span>Status <b><AdminStatusBadge status={viewing.status} /></b></span>{viewing.feedback && <span>Review notes <b>{viewing.feedback}</b></span>}</div><div className="admin-provider-doc-list"><b>Submitted document metadata</b>{viewing.documents.map((name) => <span key={name}>{name} <small>· sample metadata only</small></span>)}</div><div className="admin-dialog-actions">{viewing.status === 'pending' && <><button className="admin-button" type="button" onClick={() => openDecision(viewing, 'approved')}>Review & approve</button><button className="admin-button admin-button-outline" type="button" onClick={() => openDecision(viewing, 'rejected')}>Reject</button></>}<button className="admin-button admin-button-outline" type="button" onClick={() => setViewing(null)}>Close</button></div></section></div>}
      <AdminConfirmDialog open={Boolean(selected)} title={`${decision === 'approved' ? 'Approve' : 'Reject'} provider application?`} description={`This records a ${decision} decision for ${selected?.centerName || 'this provider application'} and updates the live provider profile.`} confirmLabel={`Confirm ${decision}`} danger={decision === 'rejected'} busy={action.busy} error={action.error} onCancel={() => setSelected(null)} onConfirm={submitDecision}>
        {decision === 'rejected' && <div className="admin-form-field"><label htmlFor="provider-feedback">Reason for rejection</label><textarea id="provider-feedback" value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Explain what needs to be corrected…" maxLength={500} required /></div>}
      </AdminConfirmDialog>
    </>
  )
}
