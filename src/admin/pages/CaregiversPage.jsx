import { useEffect, useMemo, useState } from 'react'
import { Baby, Search } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'

function CaregiverReviewRow({ caregiver, onReview }) {
  const [identityVerified, setIdentityVerified] = useState(caregiver.identityVerified)
  const [qualificationVerified, setQualificationVerified] = useState(caregiver.qualificationVerified)
  const [backgroundCheck, setBackgroundCheck] = useState(caregiver.backgroundCheck)
  useEffect(() => {
    setIdentityVerified(caregiver.identityVerified)
    setQualificationVerified(caregiver.qualificationVerified)
    setBackgroundCheck(caregiver.backgroundCheck)
  }, [caregiver.identityVerified, caregiver.qualificationVerified, caregiver.backgroundCheck])
  const review = { identityVerified, qualificationVerified, backgroundCheck }
  return (
    <tr>
      <td><span className="admin-table-primary">{caregiver.name}</span><span className="admin-table-secondary">{caregiver.role} · {caregiver.centerName}</span></td>
      <td>{caregiver.qualification}<span className="admin-table-secondary">{caregiver.experience} years’ experience</span></td>
      <td><label className="admin-check admin-verify-check"><input type="checkbox" disabled={caregiver.status !== 'pending'} checked={identityVerified} onChange={(event) => setIdentityVerified(event.target.checked)} />Identity</label><label className="admin-check admin-verify-check"><input type="checkbox" disabled={caregiver.status !== 'pending'} checked={qualificationVerified} onChange={(event) => setQualificationVerified(event.target.checked)} />Qualification</label></td>
      <td><select className="admin-control admin-small-control" value={backgroundCheck} disabled={caregiver.status !== 'pending'} onChange={(event) => setBackgroundCheck(event.target.value)} aria-label={`Background check for ${caregiver.name}`}><option value="pending">Pending</option><option value="review">Needs review</option><option value="clear">Clear</option></select></td>
      <td><AdminStatusBadge status={caregiver.status} /></td>
      <td>{caregiver.status === 'pending' ? <div className="admin-inline-actions"><button className="admin-button admin-button-compact" type="button" onClick={() => onReview(caregiver, 'approved', review)}>Approve</button><button className="admin-button admin-button-outline admin-button-compact" type="button" onClick={() => onReview(caregiver, 'rejected', review)}>Reject</button></div> : <span className="admin-table-secondary">Reviewed</span>}</td>
    </tr>
  )
}

export default function CaregiversPage() {
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('pending')
  const [selected, setSelected] = useState(null)
  const action = useAdminAction()
  const rows = useMemo(() => data.caregivers.filter((item) => (
    `${item.name} ${item.centerName} ${item.role} ${item.qualification}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'all' || item.status === filter)
  )), [data.caregivers, filter, query])

  function openReview(caregiver, decision, review) {
    action.clearFeedback()
    setSelected({ caregiver, decision, review })
  }

  async function submitReview() {
    if (!selected) return
    const { caregiver, decision, review } = selected
    const success = await action.run(`/records/caregivers/${caregiver.id}/verification`, { method: 'PATCH', body: { decision, ...review } }, `Caregiver ${decision}.`)
    if (success) setSelected(null)
  }

  return (
    <>
      <AdminPageHeading eyebrow="CAREGIVER VERIFICATION" title="Caregiver credentials" description="Review identity, qualification, experience and background-check statuses. A clear check and verified credentials are required for approval." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search caregiver or center" aria-label="Search caregivers" /></label><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter caregiver status"><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All statuses</option></select><span className="admin-count-label">{rows.length} sample records</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>CAREGIVER</th><th>QUALIFICATION</th><th>DOCUMENT CHECKS</th><th>BACKGROUND</th><th>STATUS</th><th>DECISION</th></tr></thead><tbody>{rows.map((caregiver) => <CaregiverReviewRow key={caregiver.id} caregiver={caregiver} onReview={openReview} />)}{!rows.length && <tr><td className="admin-table-empty" colSpan="6"><Baby size={17} /> No matching sample caregiver records.</td></tr>}</tbody></table></div>
      </div>
      <AdminConfirmDialog open={Boolean(selected)} title={`${selected?.decision === 'approved' ? 'Approve' : 'Reject'} caregiver?`} description={`This records a live verification decision for ${selected?.caregiver.name || 'this caregiver'}.`} confirmLabel={`Confirm ${selected?.decision}`} danger={selected?.decision === 'rejected'} busy={action.busy} error={action.error} onCancel={() => setSelected(null)} onConfirm={submitReview}>
        {selected?.decision === 'approved' && <p className="admin-dialog-hint">The server will verify that identity and qualifications are checked and the background status is clear.</p>}
      </AdminConfirmDialog>
    </>
  )
}
