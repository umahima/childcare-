import { useMemo, useState } from 'react'
import {
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  EyeOff,
  History,
  Lock,
  MapPin,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'

const availabilityLabels = {
  available: 'Available across zones',
  partial: 'Partial coverage',
  unavailable: 'Temporarily unavailable',
  not_installed: 'Not installed',
}

const workingLabels = {
  working: 'Operational & Working',
  maintenance: 'Under Maintenance',
  not_working: 'Offline / Not Working',
  not_applicable: 'Not applicable',
}

export default function CctvVerificationPage() {
  const { data } = useAdminData()
  const action = useAdminAction()
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [expandedHistoryId, setExpandedHistoryId] = useState('')
  const [dialog, setDialog] = useState(null)
  const [remarks, setRemarks] = useState('')

  const records = data?.cctv || []
  const counts = data?.cctvCounts || {
    total: records.length,
    pending: records.filter((item) => item.verificationStatus === 'pending').length,
    approved: records.filter((item) => item.verificationStatus === 'approved').length,
    rejected: records.filter((item) => item.verificationStatus === 'rejected').length,
    unsubmitted: records.filter((item) => item.verificationStatus === 'unsubmitted').length,
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return records.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.verificationStatus === statusFilter
      if (!matchesStatus) return false
      if (!query) return true
      const haystack = [
        item.centerName,
        item.city,
        item.address,
        item.provider?.name || '',
        item.provider?.email || '',
        ...(item.coverageAreas || []),
      ].join(' ').toLowerCase()
      return haystack.includes(query)
    })
  }, [records, statusFilter, search])

  function openVerifyDialog(record, decision) {
    action.clearFeedback()
    setDialog({ kind: 'verify', record, decision })
    setRemarks(record.verificationRemarks || '')
  }

  function openRemarksDialog(record) {
    action.clearFeedback()
    setDialog({ kind: 'remarks', record })
    setRemarks(record.verificationRemarks || '')
  }

  function openDeleteHistoryDialog(record, entry) {
    action.clearFeedback()
    setDialog({ kind: 'delete-history', record, entry })
  }

  async function handleConfirmDialog() {
    if (!dialog) return

    if (dialog.kind === 'verify') {
      const trimmed = remarks.trim()
      if (dialog.decision === 'rejected' && trimmed.length < 5) {
        action.setError('Add verification remarks (at least 5 characters) before rejecting CCTV details.')
        return
      }
      const ok = await action.run(
        `/cctv/${dialog.record.centerId}/verify`,
        { method: 'PATCH', body: { decision: dialog.decision, remarks: trimmed } },
        `CCTV verification for ${dialog.record.centerName} marked as ${dialog.decision}.`,
      )
      if (ok) setDialog(null)
      return
    }

    if (dialog.kind === 'remarks') {
      const trimmed = remarks.trim()
      if (!trimmed) {
        action.setError('Enter verification remarks before saving.')
        return
      }
      const ok = await action.run(
        `/cctv/${dialog.record.centerId}/remarks`,
        { method: 'PATCH', body: { remarks: trimmed } },
        `Verification remarks updated for ${dialog.record.centerName}.`,
      )
      if (ok) setDialog(null)
      return
    }

    if (dialog.kind === 'delete-history') {
      const ok = await action.run(
        `/cctv/${dialog.record.centerId}/history/${dialog.entry.id}`,
        { method: 'DELETE' },
        'Verification history entry removed.',
      )
      if (ok) setDialog(null)
    }
  }

  return (
    <>
      <AdminPageHeading
        eyebrow="LIVE MONGODB CCTV VERIFICATION"
        title="CCTV verification"
        description="Inspect daycare CCTV declarations, verify privacy-safe coverage areas, approve or reject submissions, add remarks, and manage verification history."
      />

      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />

      {/* Metric Summary */}
      <div className="admin-metric-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        <article className="admin-card admin-metric-card">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Total daycares</span>
            <span className="admin-metric-icon blue"><Camera size={16} /></span>
          </div>
          <div className="admin-metric-value">{counts.total}</div>
          <span className="admin-metric-note">Registered childcare centres</span>
        </article>
        <article className="admin-card admin-metric-card">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Pending review</span>
            <span className="admin-metric-icon peach"><Clock size={16} /></span>
          </div>
          <div className="admin-metric-value">{counts.pending}</div>
          <span className="admin-metric-note">Awaiting admin approval</span>
        </article>
        <article className="admin-card admin-metric-card">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Verified &amp; approved</span>
            <span className="admin-metric-icon mint"><CheckCircle2 size={16} /></span>
          </div>
          <div className="admin-metric-value">{counts.approved}</div>
          <span className="admin-metric-note">Visible to parents</span>
        </article>
        <article className="admin-card admin-metric-card">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Rejected / changes</span>
            <span className="admin-metric-icon lavender"><XCircle size={16} /></span>
          </div>
          <div className="admin-metric-value">{counts.rejected}</div>
          <span className="admin-metric-note">Hidden from parents</span>
        </article>
      </div>

      {/* Phase 1 & Privacy Policy Strip */}
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <div className="admin-card flex items-start gap-3 p-4">
          <span className="admin-metric-icon blue shrink-0"><EyeOff size={16} /></span>
          <div>
            <b className="text-xs font-bold text-[#1d2d42]">Coming Soon – Live CCTV Monitoring</b>
            <p className="mt-1 text-[11px] leading-relaxed text-[#667487]">
              Phase 1 verifies metadata, installation, operational readiness, and inspection records only. No live streams are accessed or stored.
            </p>
          </div>
        </div>
        <div className="admin-card flex items-start gap-3 p-4">
          <span className="admin-metric-icon peach shrink-0"><Lock size={16} /></span>
          <div>
            <b className="text-xs font-bold text-[#1d2d42]">Children’s Privacy Enforcement</b>
            <p className="mt-1 text-[11px] leading-relaxed text-[#667487]">
              Confirm coverage areas include shared spaces only and reject any submission with unsafe privacy zones before approving.
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={15} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search centre, city, provider, or coverage area…"
            aria-label="Search daycare CCTV records"
          />
        </div>
        <select
          className="admin-control"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter CCTV records by status"
        >
          <option value="all">All statuses ({counts.total})</option>
          <option value="pending">Pending review ({counts.pending})</option>
          <option value="approved">Approved ({counts.approved})</option>
          <option value="rejected">Rejected ({counts.rejected})</option>
          <option value="unsubmitted">Not submitted ({counts.unsubmitted})</option>
        </select>
        <span className="admin-count-label">{filtered.length} daycares shown</span>
      </div>

      {/* Daycare CCTV List */}
      <div className="admin-center-grid">
        {filtered.map((record) => {
          const historyOpen = expandedHistoryId === record.centerId
          return (
            <article key={record.centerId} className="admin-card admin-center-card flex flex-col justify-between">
              <div>
                <div className="admin-center-card-head">
                  <span className="admin-metric-icon blue"><Camera size={17} /></span>
                  <AdminStatusBadge status={record.verificationStatus} demo={false} />
                </div>

                <h2>{record.centerName}</h2>
                <p className="admin-center-provider">
                  Provider: {record.provider?.name || 'Unknown'} {record.provider?.email ? `· ${record.provider.email}` : ''}
                </p>
                <p className="admin-center-address">
                  <MapPin size={14} /> {record.address}, {record.city}
                </p>

                <div className="admin-center-facts">
                  <span>
                    <b>CCTV Installed</b>
                    {record.submitted ? (record.cctvInstalled ? 'Yes' : 'No') : 'Not submitted'}
                  </span>
                  <span>
                    <b>Availability</b>
                    {record.submitted ? (availabilityLabels[record.availabilityStatus] || record.availabilityStatus) : '—'}
                  </span>
                  <span>
                    <b>Working Status</b>
                    {record.submitted ? (workingLabels[record.workingStatus] || record.workingStatus) : '—'}
                  </span>
                </div>

                {record.submitted && (
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#53645b]">
                      <span><b>Camera count:</b> {record.cctvInstalled ? `${record.cameraCount} cameras` : '0'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} /> <b>Last inspection:</b> {record.lastInspectionDate || 'Not specified'}
                      </span>
                    </div>

                    {record.cctvInstalled && record.coverageAreas?.length > 0 && (
                      <div>
                        <b className="mb-1 block text-[10px] uppercase tracking-wider text-[#8a9890]">Coverage areas</b>
                        <div className="flex flex-wrap gap-1.5">
                          {record.coverageAreas.map((area) => (
                            <span key={area} className="rounded-md border border-[#dde4ee] bg-[#f4f7fb] px-2 py-0.5 text-[10px] font-medium text-[#26466d]">
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {record.description && (
                      <p className="rounded-lg border border-[#edf0ec] bg-[#fafbfd] p-2.5 text-[11px] leading-relaxed text-[#53645b]">
                        {record.description}
                      </p>
                    )}
                  </div>
                )}

                {record.verificationRemarks && (
                  <p className="admin-center-feedback mt-3">
                    <b>Remarks:</b> {record.verificationRemarks}
                  </p>
                )}
              </div>

              <div>
                <div className="admin-center-actions flex-wrap">
                  {record.submitted ? (
                    <>
                      <button
                        className="admin-button"
                        type="button"
                        onClick={() => openVerifyDialog(record, 'approved')}
                      >
                        <ShieldCheck size={14} /> {record.verificationStatus === 'approved' ? 'Re-approve' : 'Approve CCTV'}
                      </button>
                      <button
                        className="admin-button admin-button-outline"
                        type="button"
                        onClick={() => openVerifyDialog(record, 'rejected')}
                      >
                        Reject
                      </button>
                      <button
                        className="admin-button admin-button-outline"
                        type="button"
                        onClick={() => openRemarksDialog(record)}
                      >
                        <MessageSquarePlus size={14} /> Remarks
                      </button>
                      <button
                        className="admin-button admin-button-outline"
                        type="button"
                        onClick={() => setExpandedHistoryId(historyOpen ? '' : record.centerId)}
                      >
                        <History size={14} /> History ({record.verificationHistory?.length || 0})
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] text-[#7c8999]">
                      Waiting for provider to submit CCTV details in Provider Studio.
                    </span>
                  )}
                </div>

                {historyOpen && (
                  <div className="mt-3 space-y-2 border-t border-[#edf0ec] pt-3">
                    <b className="block text-[10px] uppercase tracking-wider text-[#7c8999]">
                      Verification history ({record.verificationHistory?.length || 0})
                    </b>
                    {record.verificationHistory?.length ? (
                      record.verificationHistory.map((entry) => (
                        <div key={entry.id} className="flex items-start justify-between gap-2 rounded-lg border border-[#e7ebf1] bg-[#fafbfd] p-2.5 text-[11px]">
                          <div>
                            <div className="flex items-center gap-2">
                              <b className="capitalize text-[#1d2d42]">{entry.action}</b>
                              <AdminStatusBadge status={entry.status} demo={false} />
                            </div>
                            {entry.remarks && <p className="mt-1 text-[#53645b]">{entry.remarks}</p>}
                            <small className="mt-1 block text-[10px] text-[#8a9890]">
                              {new Date(entry.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                              {entry.actorLabel ? ` · ${entry.actorLabel}` : ''}
                            </small>
                          </div>
                          <button
                            type="button"
                            className="admin-icon-button admin-icon-danger"
                            title="Remove history entry"
                            aria-label="Remove history entry"
                            onClick={() => openDeleteHistoryDialog(record, entry)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-[11px] text-[#8a9890]">No history entries recorded.</p>
                    )}
                  </div>
                )}
              </div>
            </article>
          )
        })}

        {!filtered.length && (
          <div className="admin-empty-state admin-empty-wide">
            <b>No daycare CCTV records found</b>
            <span>
              {records.length
                ? 'Try adjusting your search query or status filter.'
                : 'Once providers register childcare centres in MongoDB, their CCTV submissions will appear here.'}
            </span>
          </div>
        )}
      </div>

      {/* Confirmation & Remarks Dialog */}
      <AdminConfirmDialog
        open={Boolean(dialog)}
        title={
          dialog?.kind === 'verify'
            ? `${dialog.decision === 'approved' ? 'Approve' : 'Reject'} CCTV details?`
            : dialog?.kind === 'remarks'
              ? 'Update verification remarks'
              : 'Remove verification history entry?'
        }
        description={
          dialog?.kind === 'verify'
            ? `${dialog.decision === 'approved' ? 'Approved CCTV information becomes visible to parents on' : 'Rejected CCTV information stays hidden from parents for'} ${dialog.record.centerName}.`
            : dialog?.kind === 'remarks'
              ? `Save admin verification notes for ${dialog.record.centerName}.`
              : 'This removes the selected audit entry from this centre’s verification history.'
        }
        confirmLabel={
          dialog?.kind === 'verify'
            ? `Confirm ${dialog.decision}`
            : dialog?.kind === 'remarks'
              ? 'Save remarks'
              : 'Remove entry'
        }
        danger={dialog?.decision === 'rejected' || dialog?.kind === 'delete-history'}
        busy={action.busy}
        error={action.error}
        onCancel={() => setDialog(null)}
        onConfirm={handleConfirmDialog}
      >
        {(dialog?.kind === 'verify' || dialog?.kind === 'remarks') && (
          <div className="admin-form-field">
            <label htmlFor="cctv-admin-remarks">
              Verification remarks {dialog?.decision === 'rejected' ? '(required)' : '(optional)'}
            </label>
            <textarea
              id="cctv-admin-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                dialog?.decision === 'rejected'
                  ? 'Explain what needs to be updated (e.g., inspection date or coverage zones)…'
                  : 'Add verification notes or inspection remarks…'
              }
              maxLength={1000}
              required={dialog?.decision === 'rejected' || dialog?.kind === 'remarks'}
            />
          </div>
        )}
      </AdminConfirmDialog>
    </>
  )
}
