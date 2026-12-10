import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  EyeOff,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { api, apiErrorMessage } from '../../api/http.js'
import DashPageHeading from '../components/DashPageHeading.jsx'

const availabilityLabels = {
  available: 'Available across shared zones',
  partial: 'Partial zone coverage',
  unavailable: 'Temporarily unavailable',
  not_installed: 'Not installed',
  unverified: 'Not verified',
}

const workingLabels = {
  working: 'Operational & Working',
  maintenance: 'Under Maintenance',
  not_working: 'Offline / Not Working',
  not_applicable: 'Not applicable',
  unverified: 'Unverified',
}

export default function CctvSafetyPage() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [verifiedOnly, setVerifiedOnly] = useState(true)
  const [availabilityFilter, setAvailabilityFilter] = useState('all')

  const loadRecords = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/parent/cctv')
      setRecords(data.records || [])
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not load verified CCTV safety records.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRecords()
  }, [loadRecords])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return records.filter((item) => {
      if (verifiedOnly && !item.cctv?.verified) return false
      if (availabilityFilter !== 'all' && (!item.cctv?.verified || item.cctv?.availabilityStatus !== availabilityFilter)) return false
      if (!query) return true
      const text = [
        item.centerName,
        item.city,
        item.address,
        ...(item.cctv?.verified ? (item.cctv.coverageAreas || []) : []),
      ].join(' ').toLowerCase()
      return text.includes(query)
    })
  }, [records, search, verifiedOnly, availabilityFilter])

  const verifiedCount = useMemo(
    () => records.filter((item) => item.cctv?.verified && item.cctv?.cctvInstalled).length,
    [records],
  )

  return (
    <div className="dash-page">
      <DashPageHeading
        eyebrow="Verified centre transparency"
        title="CCTV & safety status"
        description="Explore admin-verified CCTV availability, coverage zones, and inspection details across approved childcare centres."
        action={
          <button type="button" className="dash-button dash-button-outline" onClick={loadRecords} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />

      {/* Phase 1 Coming Soon + Child Privacy Notice */}
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-[#d6e0ec] bg-[#eef3f9] p-4 text-[#1d2d42]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#26466d] text-white">
            <EyeOff size={18} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-xs font-bold uppercase tracking-wide text-[#26466d]">Phase 1 Monitoring</b>
              <span className="rounded-full bg-[#fae6dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#9e492c]">
                Coming Soon – Live CCTV Monitoring
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#526275]">
              Live video streaming is not active in Phase 1. Parents can review verified CCTV installation status, camera coverage zones, and inspection dates here.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#e7dcd4] bg-[#fdf7f3] p-4 text-[#1d2d42]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#d97852] text-white">
            <Lock size={18} />
          </span>
          <div>
            <b className="text-xs font-bold uppercase tracking-wide text-[#a34d2c]">Verified &amp; Privacy-Safe Only</b>
            <p className="mt-1 text-xs leading-relaxed text-[#625753]">
              Only admin-verified CCTV records are displayed. Shared learning, play, and entry zones are covered—restrooms and changing areas are strictly excluded.
            </p>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <section className="dash-panel mb-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7c8999]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search centre name, city, or coverage area (e.g. Play Area)…"
              aria-label="Search verified CCTV centres"
              className="w-full rounded-lg border border-[#dce3ec] bg-[#fafbfd] py-2 pl-9 pr-3 text-xs text-[#1d2d42]"
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by CCTV availability"
            className="rounded-lg border border-[#dce3ec] bg-white px-3 py-2 text-xs text-[#1d2d42]"
          >
            <option value="all">All availability statuses</option>
            <option value="available">Available across zones</option>
            <option value="partial">Partial coverage</option>
            <option value="unavailable">Temporarily unavailable</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#dce3ec] bg-[#fafbfd] px-3 py-2 text-xs font-medium text-[#1d2d42]">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="accent-[#26466d]"
            />
            Verified CCTV only ({verifiedCount})
          </label>
        </div>
      </section>

      {error && (
        <div className="dash-panel mb-4 border-[#f2cbc4] bg-[#fdf0ed] text-xs text-[#a34436]" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="dash-empty-state" role="status">
          <h2>Loading verified CCTV safety records…</h2>
        </div>
      ) : filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const info = item.cctv
            const isVerified = Boolean(info?.verified)
            const installed = isVerified && Boolean(info?.cctvInstalled)

            return (
              <article key={item.centerId} className="dash-panel flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="dash-eyebrow">{item.city} · {item.pinCode}</p>
                      <h2 className="mt-1 text-lg font-medium text-[#1d2d42]">{item.centerName}</h2>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#667487]">
                        <MapPin size={12} /> {item.address}
                      </p>
                    </div>
                    {isVerified ? (
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                        installed
                          ? 'border-[#c4e3d2] bg-[#e6f3ec] text-[#246642]'
                          : 'border-[#dce3ec] bg-[#eef3f9] text-[#26466d]'
                      }`}>
                        <BadgeCheck size={13} />
                        {installed ? 'Verified CCTV Installed' : 'Verified · No CCTV'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#e3e7ee] bg-[#f4f6f9] px-2.5 py-1 text-[11px] font-semibold text-[#5b697c]">
                        <ShieldAlert size={13} /> CCTV Not Verified Yet
                      </span>
                    )}
                  </div>

                  {isVerified ? (
                    <div className="mt-4 space-y-3 rounded-xl border border-[#e4e9f0] bg-[#fafbfd] p-3.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Availability</span>
                          <b className="text-[#1d2d42]">{availabilityLabels[info.availabilityStatus] || info.availabilityStatus}</b>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Working status</span>
                          <b className="inline-flex items-center gap-1 text-[#1d2d42]">
                            {info.workingStatus === 'working' && <CheckCircle2 size={12} className="text-[#246642]" />}
                            {workingLabels[info.workingStatus] || info.workingStatus}
                          </b>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Camera count</span>
                          <b className="text-[#1d2d42]">{installed ? `${info.cameraCount} cameras` : '0 cameras'}</b>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Last inspection</span>
                          <b className="inline-flex items-center gap-1 text-[#1d2d42]">
                            <Calendar size={12} /> {info.lastInspectionDate || 'Recorded'}
                          </b>
                        </div>
                      </div>

                      {installed && info.coverageAreas?.length > 0 && (
                        <div>
                          <span className="mb-1.5 block text-[10px] uppercase tracking-wider text-[#7c8999]">
                            Verified coverage areas
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {info.coverageAreas.map((area) => (
                              <span key={area} className="rounded-md border border-[#d6e0ec] bg-white px-2 py-0.5 text-[11px] font-medium text-[#26466d]">
                                {area}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {info.description && (
                        <p className="border-t border-[#e7ebf1] pt-2 text-[11px] leading-relaxed text-[#526275]">
                          {info.description}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-[#dce3ec] bg-[#fafbfd] p-3.5 text-xs text-[#667487]">
                      This centre’s CCTV declaration has not completed admin verification yet. Only verified CCTV safety details are shared with parents.
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef1f6] pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#7c8999]">
                    <Camera size={12} /> {info?.liveMonitoringStatus || 'Coming Soon – Live CCTV Monitoring'}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link className="dash-button dash-button-outline" to={`/dashboard/centers/${item.centerId}`}>
                      <ShieldCheck size={14} /> Centre details
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="dash-empty-state">
          <span><Camera size={22} /></span>
          <h2>No matching CCTV records found</h2>
          <p>
            {verifiedOnly
              ? 'No approved centres match your current filters with verified CCTV yet. Try unchecking “Verified CCTV only” or adjusting your search.'
              : 'No approved centres matched your search.'}
          </p>
          {verifiedOnly && (
            <button className="dash-button dash-button-outline" type="button" onClick={() => { setVerifiedOnly(false); setAvailabilityFilter('all'); setSearch('') }}>
              Show all approved centres
            </button>
          )}
        </div>
      )}
    </div>
  )
}
