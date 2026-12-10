import { useMemo, useState } from 'react'
import { ChartNoAxesCombined, Download, Search } from 'lucide-react'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import { AdminMonthlyBookingChart, AdminStatusDonut, bookingStatuses, getBookingStatusCounts } from '../components/AdminCharts.jsx'
import { useAdminData } from '../data/useAdminData.js'
import { adminRequest } from '../adminApi.js'
import { formatAdminCurrency, formatAdminDate } from '../adminUtils.js'

export default function ReportsPage() {
  const { data } = useAdminData()
  const [filters, setFilters] = useState({ from: '', to: '', city: '', providerId: '', status: '' })
  const [report, setReport] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const providers = useMemo(() => data.providers, [data.providers])
  const cities = useMemo(() => [...new Set(data.bookings.map((item) => item.city))].sort(), [data.bookings])
  const statuses = bookingStatuses.map((status) => status.key)

  async function generate(event) {
    event.preventDefault()
    setError('')
    if (filters.from && filters.to && filters.from > filters.to) {
      setError('Start date must be on or before end date.')
      return
    }
    setBusy(true)
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
      const result = await adminRequest(`/reports?${params.toString()}`)
      setReport(result.report)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AdminPageHeading eyebrow="REPORTING & ANALYTICS" title="Booking reports" description="Generate a filtered view of live bookings by service date, city, provider and status." />
      {error && <AdminFeedback error={error} onDismiss={() => setError('')} />}
      <section className="admin-card admin-panel admin-report-filters">
        <div className="admin-section-head"><div><h2>Report filters</h2><p>Use service dates, not record creation dates.</p></div><Search size={16} color="#8ba194" /></div>
        <form className="admin-report-form" onSubmit={generate}>
          <div className="admin-form-field"><label htmlFor="report-from">From</label><input id="report-from" type="date" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} /></div>
          <div className="admin-form-field"><label htmlFor="report-to">To</label><input id="report-to" type="date" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} /></div>
          <div className="admin-form-field"><label htmlFor="report-city">City</label><select id="report-city" value={filters.city} onChange={(event) => setFilters((current) => ({ ...current, city: event.target.value }))}><option value="">All cities</option>{cities.map((city) => <option value={city} key={city}>{city}</option>)}</select></div>
          <div className="admin-form-field"><label htmlFor="report-provider">Provider</label><select id="report-provider" value={filters.providerId} onChange={(event) => setFilters((current) => ({ ...current, providerId: event.target.value }))}><option value="">All providers</option>{providers.map((provider) => <option value={provider.userId} key={provider.id}>{provider.centerName}</option>)}</select></div>
          <div className="admin-form-field"><label htmlFor="report-status">Booking status</label><select id="report-status" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}><option value="">All statuses</option>{statuses.map((status) => <option value={status} key={status}>{status}</option>)}</select></div>
          <button className="admin-button" type="submit" disabled={busy}>{busy ? <><span className="admin-spinner admin-spinner-light" /> Generating…</> : <><ChartNoAxesCombined size={14} /> Generate report</>}</button>
        </form>
      </section>
      {report ? <section className="admin-report-results">
        <div className="admin-report-summary">
          <article className="admin-card admin-metric-card"><span className="admin-metric-label">Matching bookings</span><div className="admin-metric-value">{report.count}</div><span className="admin-metric-note">Sample records within selected filters</span></article>
          <article className="admin-card admin-metric-card"><span className="admin-metric-label">Booking amount</span><div className="admin-metric-value">{formatAdminCurrency(report.estimatedAmount)}</div><span className="admin-metric-note">Gross booking value, not a payout</span></article>
          <article className="admin-card admin-panel"><div className="admin-section-head"><div><h2>All booking statuses</h2><p>Zero-count statuses are included.</p></div></div><div className="admin-status-breakdown">{bookingStatuses.map(({ key: status }) => <div key={status}><AdminStatusBadge status={status} /><b>{report.byStatus[status] || 0}</b></div>)}</div></article>
        </div>
        <div className="admin-report-charts">
          <section className="admin-card admin-panel"><div className="admin-section-head"><div><h2>Status distribution</h2><p>Filtered bookings · select a legend item to highlight</p></div></div><AdminStatusDonut counts={getBookingStatusCounts(report.bookings)} total={report.count} amount={report.estimatedAmount} label="Filtered bookings" /></section>
          <section className="admin-card admin-panel"><div className="admin-section-head"><div><h2>Monthly bookings</h2><p>Filtered report data, last six months</p></div></div><AdminMonthlyBookingChart bookings={report.bookings} /></section>
        </div>
        <div className="admin-card admin-panel"><div className="admin-section-head"><div><h2>Report rows</h2><p>Live booking records within the selected filters.</p></div><span className="admin-report-lock"><Download size={14} /> Export not enabled</span></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>BOOKING</th><th>PARENT / PROVIDER</th><th>CENTER / CITY</th><th>DATE</th><th>STATUS</th><th>AMOUNT</th></tr></thead><tbody>{report.bookings.map((booking) => <tr key={booking.id}><td><span className="admin-table-primary">{booking.id}</span></td><td>{booking.parent}<span className="admin-table-secondary">{booking.provider}</span></td><td>{booking.center}<span className="admin-table-secondary">{booking.city}</span></td><td>{formatAdminDate(booking.careDate)}</td><td><AdminStatusBadge status={booking.status} /></td><td>{formatAdminCurrency(booking.amount)}</td></tr>)}{!report.bookings.length && <tr><td className="admin-table-empty" colSpan="6">No bookings matched the selected filters.</td></tr>}</tbody></table></div></div>
      </section> : <div className="admin-report-placeholder"><ChartNoAxesCombined size={20} /><b>Your report will appear here</b><span>Choose filters and generate a live booking report.</span></div>}
    </>
  )
}
