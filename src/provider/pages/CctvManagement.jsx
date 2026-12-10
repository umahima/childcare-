import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  EyeOff,
  History,
  Info,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react'
import { apiErrorMessage } from '../../api/http.js'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import { useProvider } from '../useProvider.js'

const defaultRecommendedAreas = [
  'Main Entrance',
  'Reception & Drop-off',
  'Indoor Play Area',
  'Learning Classrooms',
  'Nap & Rest Room',
  'Dining & Meal Area',
  'Outdoor Garden & Play',
  'Hallways & Corridors',
]

const forbiddenAreaWords = ['restroom', 'bathroom', 'toilet', 'washroom', 'lavatory', 'wc', 'changing', 'diaper', 'nappy', 'locker', 'shower', 'bath']

const verificationBadgeStyles = {
  approved: 'bg-[#e6f3ec] text-[#246642] border-[#c4e3d2]',
  pending: 'bg-[#fef6e7] text-[#9b651f] border-[#f4dfb6]',
  rejected: 'bg-[#fdf0ed] text-[#a34436] border-[#f2cbc4]',
  unsubmitted: 'bg-[#eef1f6] text-[#556477] border-[#d7dfe9]',
}

const verificationLabels = {
  approved: 'Verified & Approved',
  pending: 'Pending Admin Review',
  rejected: 'Changes Requested',
  unsubmitted: 'Not Submitted',
}

const availabilityLabels = {
  available: 'Available across listed zones',
  partial: 'Partial zone coverage',
  unavailable: 'Temporarily unavailable',
  not_installed: 'Not installed',
}

const workingLabels = {
  working: 'Operational & Working',
  maintenance: 'Under Maintenance',
  not_working: 'Not Working / Offline',
  not_applicable: 'Not applicable',
}

export default function CctvManagement() {
  const { center, cctv, cctvRecords, recommendedCoverageAreas, saveCctv, loading } = useProvider()
  const [selectedCenterId, setSelectedCenterId] = useState('')
  const [cctvInstalled, setCctvInstalled] = useState(false)
  const [availabilityStatus, setAvailabilityStatus] = useState('available')
  const [workingStatus, setWorkingStatus] = useState('working')
  const [cameraCount, setCameraCount] = useState('4')
  const [coverageAreas, setCoverageAreas] = useState([])
  const [customArea, setCustomArea] = useState('')
  const [lastInspectionDate, setLastInspectionDate] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const areaOptions = recommendedCoverageAreas?.length ? recommendedCoverageAreas : defaultRecommendedAreas

  const activeRecord = useMemo(() => {
    if (selectedCenterId && cctvRecords?.length) {
      return cctvRecords.find((item) => item.centerId === selectedCenterId) || cctv
    }
    return cctv || cctvRecords?.[0] || null
  }, [cctv, cctvRecords, selectedCenterId])

  useEffect(() => {
    if (!selectedCenterId && (cctv?.centerId || center?.id)) {
      setSelectedCenterId(cctv?.centerId || center?.id || '')
    }
  }, [cctv?.centerId, center?.id, selectedCenterId])

  useEffect(() => {
    if (!activeRecord) return
    setCctvInstalled(Boolean(activeRecord.cctvInstalled))
    setAvailabilityStatus(activeRecord.cctvInstalled ? (activeRecord.availabilityStatus || 'available') : 'available')
    setWorkingStatus(activeRecord.cctvInstalled ? (activeRecord.workingStatus || 'working') : 'working')
    setCameraCount(activeRecord.cameraCount > 0 ? String(activeRecord.cameraCount) : '4')
    setCoverageAreas(activeRecord.coverageAreas || [])
    setLastInspectionDate(activeRecord.lastInspectionDate || '')
    setDescription(activeRecord.description || '')
  }, [activeRecord])

  function toggleArea(area) {
    setError('')
    setCoverageAreas((current) =>
      current.includes(area) ? current.filter((item) => item !== area) : [...current, area],
    )
  }

  function handleAddCustomArea() {
    setError('')
    const trimmed = customArea.trim()
    if (!trimmed) return
    if (trimmed.length > 80) {
      setError('Coverage area names must be 80 characters or fewer.')
      return
    }
    const lower = trimmed.toLowerCase()
    if (forbiddenAreaWords.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower))) {
      setError('Restrooms, washrooms, and changing areas cannot be monitored by CCTV to protect children’s privacy.')
      return
    }
    if (!coverageAreas.includes(trimmed)) {
      setCoverageAreas((current) => [...current, trimmed])
    }
    setCustomArea('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!center && !activeRecord?.centerId) {
      setError('Please create your childcare centre profile first.')
      return
    }

    if (cctvInstalled) {
      const count = Number(cameraCount)
      if (!Number.isInteger(count) || count < 1 || count > 200) {
        setError('Camera count must be a whole number between 1 and 200.')
        return
      }
      if (!coverageAreas.length) {
        setError('Select at least one shared coverage area.')
        return
      }
      if (!lastInspectionDate) {
        setError('Enter the last CCTV inspection date.')
        return
      }
      if (description.trim().length < 10) {
        setError('Provide a short safety and privacy description (at least 10 characters).')
        return
      }
    }

    setSaving(true)
    try {
      const saved = await saveCctv(
        cctvInstalled
          ? {
              cctvInstalled: true,
              availabilityStatus,
              workingStatus,
              cameraCount: Number(cameraCount),
              coverageAreas,
              lastInspectionDate,
              description: description.trim(),
            }
          : {
              cctvInstalled: false,
              availabilityStatus: 'not_installed',
              workingStatus: 'not_applicable',
              cameraCount: 0,
              coverageAreas: [],
              lastInspectionDate: lastInspectionDate || '',
              description: description.trim(),
            },
        selectedCenterId || activeRecord?.centerId || center?.id,
      )
      setMessage('CCTV details saved and queued for admin verification. Parents will see these details once approved.')
      if (saved?.centerId) setSelectedCenterId(saved.centerId)
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not save CCTV details.'))
    } finally {
      setSaving(false)
    }
  }

  const verificationStatus = activeRecord?.verificationStatus || 'unsubmitted'
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="provider-page">
      <ProviderPageHeading
        eyebrow="Safety & transparency"
        title="CCTV management"
        description="Maintain accurate CCTV installation, operational status, coverage zones, and inspection details. Admin verification is required before parents can view CCTV details."
      />

      {/* Coming Soon & Child Privacy Notice */}
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-[#d6e0ec] bg-[#eef3f9] p-4 text-[#1d2d42]">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#26466d] text-white">
            <EyeOff size={18} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-xs font-bold tracking-wide uppercase text-[#26466d]">Phase 1 Safety Info</b>
              <span className="rounded-full bg-[#fae6dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#9e492c]">
                Coming Soon – Live CCTV Monitoring
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#526275]">
              Live video streaming and hardware camera connections are disabled in Phase 1. Only verified installation, coverage zones, and inspection metadata are shared with parents.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#e7dcd4] bg-[#fdf7f3] p-4 text-[#1d2d42]">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#d97852] text-white">
            <Lock size={18} />
          </span>
          <div>
            <b className="text-xs font-bold tracking-wide uppercase text-[#a34d2c]">Children’s Privacy Protection</b>
            <p className="mt-1 text-xs leading-relaxed text-[#625753]">
              Cameras must only cover shared learning, entry, and play areas. Restrooms, washrooms, and diaper-changing spaces are strictly prohibited from CCTV coverage.
            </p>
          </div>
        </div>
      </div>

      {!loading && !center && !activeRecord?.centerId ? (
        <section className="provider-panel">
          <div className="flex flex-col items-start gap-3 py-4">
            <span className="provider-panel-icon provider-tone-peach"><Camera size={18} /></span>
            <h2 className="text-lg font-medium text-[#1d2d42]">Register your centre profile first</h2>
            <p className="text-xs text-[#667487]">
              Create your childcare centre profile before configuring CCTV installation and safety verification details.
            </p>
            <Link className="provider-button" to="/provider/center">Go to Centre management</Link>
          </div>
        </section>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          {/* Main CCTV Form */}
          <form className="provider-panel" onSubmit={handleSubmit}>
            <div className="provider-panel-heading">
              <div>
                <p className="provider-eyebrow">Centre CCTV declaration</p>
                <h2>{activeRecord?.centerName || center?.name || 'Update CCTV safety profile'}</h2>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${verificationBadgeStyles[verificationStatus] || verificationBadgeStyles.unsubmitted}`}>
                {verificationStatus === 'approved' ? <CheckCircle2 size={13} /> : verificationStatus === 'rejected' ? <AlertTriangle size={13} /> : <Clock size={13} />}
                {verificationLabels[verificationStatus] || 'Not Submitted'}
              </span>
            </div>

            {cctvRecords?.length > 1 && (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-[#556477]">
                  Select centre
                  <select
                    className="mt-1.5 w-full rounded-lg border border-[#dce3ec] bg-[#fafbfd] px-3 py-2 text-xs text-[#1d2d42]"
                    value={selectedCenterId}
                    onChange={(event) => setSelectedCenterId(event.target.value)}
                  >
                    {cctvRecords.map((item) => (
                      <option key={item.centerId} value={item.centerId}>{item.centerName}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {/* CCTV Installed Yes / No */}
            <div className="mb-5">
              <p className="provider-eyebrow mb-2">CCTV Installed</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => { setCctvInstalled(true); setError('') }}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    cctvInstalled
                      ? 'border-[#26466d] bg-[#eef3f9] text-[#1d2d42] shadow-xs'
                      : 'border-[#e3e7ee] bg-white text-[#667487] hover:border-[#b9c7da]'
                  }`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${cctvInstalled ? 'bg-[#26466d] text-white' : 'bg-[#f1f3f7] text-[#667487]'}`}>
                    <Camera size={17} />
                  </span>
                  <span>
                    <b className="block text-xs font-bold">Yes, CCTV Installed</b>
                    <small className="text-[11px] opacity-80">Specify cameras &amp; zones</small>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => { setCctvInstalled(false); setError('') }}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    !cctvInstalled
                      ? 'border-[#26466d] bg-[#eef3f9] text-[#1d2d42] shadow-xs'
                      : 'border-[#e3e7ee] bg-white text-[#667487] hover:border-[#b9c7da]'
                  }`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${!cctvInstalled ? 'bg-[#26466d] text-white' : 'bg-[#f1f3f7] text-[#667487]'}`}>
                    <EyeOff size={17} />
                  </span>
                  <span>
                    <b className="block text-xs font-bold">No CCTV Installed</b>
                    <small className="text-[11px] opacity-80">Declare without cameras</small>
                  </span>
                </button>
              </div>
            </div>

            {cctvInstalled && (
              <>
                <div className="provider-form-grid">
                  <label>
                    CCTV availability
                    <select value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value)}>
                      <option value="available">Available across shared areas</option>
                      <option value="partial">Partial zone coverage</option>
                      <option value="unavailable">Temporarily unavailable</option>
                    </select>
                  </label>

                  <label>
                    Working status
                    <select value={workingStatus} onChange={(e) => setWorkingStatus(e.target.value)}>
                      <option value="working">Operational &amp; Working</option>
                      <option value="maintenance">Under Maintenance</option>
                      <option value="not_working">Not Working / Offline</option>
                    </select>
                  </label>

                  <label>
                    Camera count
                    <input
                      type="number"
                      min={1}
                      max={200}
                      required
                      value={cameraCount}
                      onChange={(e) => setCameraCount(e.target.value)}
                      placeholder="e.g. 6"
                    />
                  </label>

                  <label>
                    Last inspection date
                    <input
                      type="date"
                      required
                      max={today}
                      value={lastInspectionDate}
                      onChange={(e) => setLastInspectionDate(e.target.value)}
                    />
                  </label>
                </div>

                {/* Coverage Areas */}
                <div className="provider-form-group mt-4">
                  <p className="provider-eyebrow">Coverage areas (shared zones only)</p>
                  <div className="provider-chip-group mt-2">
                    {areaOptions.map((area) => (
                      <button
                        key={area}
                        type="button"
                        className={coverageAreas.includes(area) ? 'provider-chip selected' : 'provider-chip'}
                        onClick={() => toggleArea(area)}
                      >
                        {area}
                      </button>
                    ))}
                    {coverageAreas
                      .filter((area) => !areaOptions.includes(area))
                      .map((area) => (
                        <button
                          key={area}
                          type="button"
                          className="provider-chip selected inline-flex items-center gap-1"
                          onClick={() => toggleArea(area)}
                        >
                          {area} <X size={12} />
                        </button>
                      ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={customArea}
                      maxLength={80}
                      onChange={(e) => setCustomArea(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddCustomArea()
                        }
                      }}
                      placeholder="Add another shared area (e.g. Library Corner)"
                      className="flex-1 rounded-lg border border-[#e3e7ee] bg-[#fafbfd] px-3 py-2 text-xs text-[#1d2d42]"
                    />
                    <button type="button" className="provider-button provider-button-outline provider-button-small" onClick={handleAddCustomArea}>
                      <Plus size={14} /> Add zone
                    </button>
                  </div>
                </div>
              </>
            )}

            {!cctvInstalled && (
              <div className="provider-form-grid">
                <label>
                  Last safety check date (optional)
                  <input
                    type="date"
                    max={today}
                    value={lastInspectionDate}
                    onChange={(e) => setLastInspectionDate(e.target.value)}
                  />
                </label>
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#556477]">
                Safety &amp; CCTV description
                <textarea
                  rows={3}
                  maxLength={1500}
                  required={cctvInstalled}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    cctvInstalled
                      ? 'Describe camera placement, recording retention policy, authorized staff access, and how children’s privacy is protected.'
                      : 'Optional note about your supervision and physical safety procedures.'
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#e3e7ee] bg-[#fafbfd] p-3 text-xs text-[#1d2d42]"
                />
              </label>
            </div>

            {error && <p className="provider-form-message mt-3 text-[#a34436]" role="alert">{error}</p>}
            {message && <p className="provider-form-message mt-3 text-[#246642]" role="status">{message}</p>}

            <div className="provider-form-actions mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#667487]">
                <Info size={13} /> Saving submits or re-queues your CCTV details for admin review.
              </span>
              <button className="provider-button" type="submit" disabled={saving}>
                <Save size={15} /> {saving ? 'Saving…' : activeRecord?.id ? 'Update CCTV details' : 'Save CCTV details'}
              </button>
            </div>
          </form>

          {/* Status, Admin Remarks & Verification History */}
          <div className="flex flex-col gap-5">
            <section className="provider-panel">
              <div className="provider-panel-heading">
                <div>
                  <p className="provider-eyebrow">Current verification</p>
                  <h2>Status &amp; summary</h2>
                </div>
                <span className="provider-panel-icon provider-tone-blue"><ShieldCheck size={17} /></span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="provider-status-row">
                  <span>Admin verification</span>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${verificationBadgeStyles[verificationStatus] || verificationBadgeStyles.unsubmitted}`}>
                    {verificationLabels[verificationStatus]}
                  </span>
                </div>
                <div className="provider-status-row">
                  <span>CCTV installed</span>
                  <b>{activeRecord?.cctvInstalled ? 'Yes' : 'No'}</b>
                </div>
                <div className="provider-status-row">
                  <span>Availability</span>
                  <b>{availabilityLabels[activeRecord?.availabilityStatus || 'not_installed']}</b>
                </div>
                <div className="provider-status-row">
                  <span>Working status</span>
                  <b>{workingLabels[activeRecord?.workingStatus || 'not_applicable']}</b>
                </div>
                <div className="provider-status-row">
                  <span>Camera count</span>
                  <b>{activeRecord?.cctvInstalled ? `${activeRecord.cameraCount} cameras` : '0'}</b>
                </div>
                <div className="provider-status-row">
                  <span>Last inspection</span>
                  <b>{activeRecord?.lastInspectionDate || 'Not recorded'}</b>
                </div>
              </div>

              {activeRecord?.verificationRemarks && (
                <div className={`mt-4 rounded-lg border p-3 text-xs ${
                  verificationStatus === 'rejected'
                    ? 'border-[#f2cbc4] bg-[#fdf0ed] text-[#8d382c]'
                    : 'border-[#d6e0ec] bg-[#eef3f9] text-[#26466d]'
                }`}>
                  <b className="block text-[11px] uppercase tracking-wider">Admin verification remarks</b>
                  <p className="mt-1 leading-relaxed">{activeRecord.verificationRemarks}</p>
                </div>
              )}

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#e3e7ee] bg-[#fafbfd] p-3 text-[11px] text-[#556477]">
                <BadgeCheck size={15} className="shrink-0 text-[#26466d]" />
                <span>Only <b>Verified &amp; Approved</b> CCTV records are visible to parents on the platform.</span>
              </div>
            </section>

            <section className="provider-panel">
              <div className="provider-panel-heading">
                <div>
                  <p className="provider-eyebrow">Audit trail</p>
                  <h2>Verification history</h2>
                </div>
                <span className="provider-panel-icon provider-tone-peach"><History size={17} /></span>
              </div>

              {activeRecord?.verificationHistory?.length ? (
                <div className="space-y-3">
                  {activeRecord.verificationHistory.slice(0, 8).map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-[#e7ebf1] bg-[#fafbfd] p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold capitalize text-[#1d2d42]">
                          {entry.action} ({entry.actorRole})
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${verificationBadgeStyles[entry.status] || verificationBadgeStyles.unsubmitted}`}>
                          {entry.status}
                        </span>
                      </div>
                      {entry.remarks && <p className="mt-1 text-[11px] text-[#526275]">{entry.remarks}</p>}
                      <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#7c8999]">
                        <Calendar size={11} />
                        <span>{new Date(entry.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                        {entry.actorLabel && <span>· {entry.actorLabel}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#667487]">
                  No verification history yet. Save your CCTV details to submit your first safety declaration.
                </p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
