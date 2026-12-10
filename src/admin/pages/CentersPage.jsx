import { useEffect, useMemo, useState } from 'react'
import { Building2, CheckCircle2, ClipboardCheck, MapPin } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

function CenterReviewCard({ center, onReview }) {
  const [checklist, setChecklist] = useState({})
  useEffect(() => {
    setChecklist(Object.fromEntries(center.safetyChecklist.map((item) => [item.id, item.checked])))
  }, [center.safetyChecklist])
  const complete = center.safetyChecklist.every((item) => checklist[item.id])
  return (
    <article className="admin-card admin-center-card">
      <div className="admin-center-card-head"><span className="admin-metric-icon blue"><Building2 size={17} /></span><AdminStatusBadge status={center.status} /></div>
      <h2>{center.name}</h2>
      <p className="admin-center-provider">Provider record · {center.providerId}</p>
      <p className="admin-center-address"><MapPin size={14} />{center.address}</p>
      <div className="admin-center-facts"><span><b>Capacity</b>{center.capacity} children</span><span><b>Hours</b>{center.hours}</span><span><b>Submitted</b>{formatAdminDate(center.submittedAt)}</span></div>
      <div className="admin-checklist"><div><ClipboardCheck size={14} /><b>Safety review checklist</b></div>{center.safetyChecklist.map((item) => <label className="admin-check" key={item.id}><input type="checkbox" checked={Boolean(checklist[item.id])} disabled={center.status !== 'pending'} onChange={(event) => setChecklist((current) => ({ ...current, [item.id]: event.target.checked }))} />{item.label}</label>)}</div>
      {center.feedback && <p className="admin-center-feedback">Previous review: {center.feedback}</p>}
      {center.status === 'pending' ? <div className="admin-center-actions"><button className="admin-button" type="button" disabled={!complete} onClick={() => onReview(center, 'approved', checklist)}>Approve center</button><button className="admin-button admin-button-outline" type="button" onClick={() => onReview(center, 'rejected', checklist)}>Request changes</button></div> : <div className="admin-center-reviewed"><CheckCircle2 size={14} /> Reviewed sample record</div>}
    </article>
  )
}

export default function CentersPage() {
  const { data } = useAdminData()
  const [filter, setFilter] = useState('pending')
  const [selected, setSelected] = useState(null)
  const [feedback, setFeedback] = useState('')
  const action = useAdminAction()
  const rows = useMemo(() => data.centers.filter((center) => filter === 'all' || center.status === filter), [data.centers, filter])

  function openReview(center, decision, checklist) {
    action.clearFeedback()
    setSelected({ center, decision, checklist })
    setFeedback('')
  }

  async function submitReview() {
    if (!selected) return
    if (selected.decision === 'rejected' && feedback.trim().length < 5) {
      action.setError('Add a short reason before requesting changes.')
      return
    }
    const success = await action.run(`/records/centers/${selected.center.id}/verification`, {
      method: 'PATCH',
      body: { decision: selected.decision, feedback: feedback.trim(), checklist: selected.checklist },
    }, `Center ${selected.decision}.`)
    if (success) setSelected(null)
  }

  return (
    <>
      <AdminPageHeading eyebrow="CENTER VERIFICATION" title="Safety review" description="Review center details and safety checklist items. Approval requires every checklist item to pass." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-toolbar"><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter centers by status"><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Needs changes</option><option value="all">All centers</option></select><span className="admin-count-label">{rows.length} sample centers</span></div>
      <div className="admin-center-grid">{rows.map((center) => <CenterReviewCard key={center.id} center={center} onReview={openReview} />)}{!rows.length && <div className="admin-empty-state admin-empty-wide"><b>No matching center records</b>Try a different review status.</div>}</div>
      <AdminConfirmDialog open={Boolean(selected)} title={`${selected?.decision === 'approved' ? 'Approve' : 'Request changes for'} center?`} description={`This records a ${selected?.decision} decision for ${selected?.center.name || 'this center'} and updates live center availability.`} confirmLabel={`Confirm ${selected?.decision}`} danger={selected?.decision === 'rejected'} busy={action.busy} error={action.error} onCancel={() => setSelected(null)} onConfirm={submitReview}>
        {selected?.decision === 'rejected' && <div className="admin-form-field"><label htmlFor="center-feedback">Review notes</label><textarea id="center-feedback" value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Describe the sample documents or safety updates needed…" maxLength={500} required /></div>}
      </AdminConfirmDialog>
    </>
  )
}
