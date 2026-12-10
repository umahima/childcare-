import { Activity, Baby, Building2, Camera, ChartNoAxesCombined, ClipboardList, FileClock, MessageSquareWarning, ShieldCheck, UserRoundCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import { AdminMonthlyBookingChart, AdminStatusDonut, getBookingStatusCounts } from '../components/AdminCharts.jsx'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

const metrics = [
  { key: 'users', label: 'Total users', icon: Users, tone: 'blue', note: 'Parents and providers' },
  { key: 'providers', label: 'Providers', icon: UserRoundCheck, tone: 'peach', note: 'Applications and providers' },
  { key: 'centers', label: 'Childcare centers', icon: Building2, tone: 'mint', note: 'Verification records' },
  { key: 'pending', label: 'Pending reviews', icon: FileClock, tone: 'lavender', note: 'Provider, center and caregiver' },
  { key: 'bookings', label: 'Bookings', icon: ClipboardList, tone: 'blue', note: 'Live booking records' },
  { key: 'reports', label: 'Reports & complaints', icon: MessageSquareWarning, tone: 'peach', note: 'Reporting and support cases' },
]

export default function AdminOverviewPage() {
  const { data } = useAdminData()
  const counts = {
    users: data.parents.length + data.providers.length,
    providers: data.providers.length,
    centers: data.centers.length,
    pending: [...data.providers, ...data.centers, ...data.caregivers].filter((item) => item.status === 'pending').length,
    bookings: data.bookings.length,
    reports: data.disputes.length,
  }
  const bookingStatusCounts = getBookingStatusCounts(data.bookings)
  const activity = data.audit.slice(0, 5)

  return (
    <>
      <AdminPageHeading eyebrow="PLATFORM SNAPSHOT" title="Good morning, admin" description="A clear view of live review queues and platform activity." />
      <div className="admin-metric-grid">
        {metrics.map(({ key, label, icon: Icon, tone, note }) => <article className="admin-card admin-metric-card" key={key}><div className="admin-metric-top"><span className="admin-metric-label">{label}</span><span className={`admin-metric-icon ${tone}`}><Icon size={16} /></span></div><div className="admin-metric-value">{counts[key]}</div><span className="admin-metric-note">{note}</span></article>)}
      </div>
      <div className="admin-overview-grid">
        <section className="admin-card admin-panel">
          <div className="admin-section-head"><div><h2>Recent admin activity</h2><p>Actions recorded in this workspace</p></div><Activity size={17} color="#8ba194" /></div>
          {activity.length ? <div className="admin-activity-list">{activity.map((item) => <div className="admin-activity-item" key={item.id}><span className="admin-activity-dot"><ShieldCheck size={14} /></span><div><p>{item.summary}</p><small>{item.actor} · {formatAdminDate(item.date)}</small></div></div>)}</div> : <div className="admin-empty-state"><b>No actions recorded yet</b>Moderation actions taken here will appear in the activity log.</div>}
        </section>
      </div>
      <div className="admin-analytics-grid">
        <section className="admin-card admin-panel">
          <div className="admin-section-head"><div><h2>Booking status distribution</h2><p>All five booking statuses, including zero-count statuses</p></div><ClipboardList size={17} color="#8ba194" /></div>
          <AdminStatusDonut counts={bookingStatusCounts} total={data.bookings.length} label="All bookings" />
          <Link className="admin-button admin-button-outline" style={{ marginTop: 15 }} to="/admin/bookings">View all bookings</Link>
        </section>
        <section className="admin-card admin-panel">
          <div className="admin-section-head"><div><h2>Bookings over time</h2><p>Monthly counts, grouped by status</p></div><ChartNoAxesCombined size={17} color="#8ba194" /></div>
          <AdminMonthlyBookingChart bookings={data.bookings} />
          <Link className="admin-button admin-button-outline" style={{ marginTop: 15 }} to="/admin/reports">Explore reports</Link>
        </section>
      </div>
      <div className="admin-queue-grid">
        <Link to="/admin/providers" className="admin-queue-card"><span className="admin-metric-icon peach"><UserRoundCheck size={17} /></span><div><b>{data.providers.filter((item) => item.status === 'pending').length} provider applications</b><small>Waiting for review</small></div><span className="admin-queue-arrow">→</span></Link>
        <Link to="/admin/centers" className="admin-queue-card"><span className="admin-metric-icon blue"><Building2 size={17} /></span><div><b>{data.centers.filter((item) => item.status === 'pending').length} centers to verify</b><small>Safety checklist required</small></div><span className="admin-queue-arrow">→</span></Link>
        <Link to="/admin/caregivers" className="admin-queue-card"><span className="admin-metric-icon lavender"><Baby size={17} /></span><div><b>{data.caregivers.filter((item) => item.status === 'pending').length} caregivers to review</b><small>Credentials and background status</small></div><span className="admin-queue-arrow">→</span></Link>
        <Link to="/admin/cctv" className="admin-queue-card"><span className="admin-metric-icon mint"><Camera size={17} /></span><div><b>{(data.cctv || []).filter((item) => item.verificationStatus === 'pending').length} CCTV declarations to verify</b><small>Live MongoDB safety &amp; privacy review</small></div><span className="admin-queue-arrow">→</span></Link>
      </div>
      <div className="admin-demo-footnote"><AdminStatusBadge status="pending" /><span>Live figures are derived from MongoDB records. Demo content modules are clearly separated.</span></div>
    </>
  )
}
