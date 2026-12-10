import { useMemo } from 'react'
import { ArrowRight, ArrowUpRight, BadgeIndianRupee, CalendarDays, ChartNoAxesCombined, Clock3, Plus, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProvider } from '../useProvider.js'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderMetricCard from '../components/ProviderMetricCard.jsx'
import ProviderBookingTable from '../components/ProviderBookingTable.jsx'
import ProviderStatus from '../components/ProviderStatus.jsx'
import ProviderBarChart from '../components/ProviderBarChart.jsx'
import { formatProviderMoney } from '../providerUtils.js'

export default function ProviderOverview() {
  const { provider, bookings, earnings, center, caregivers, cctv } = useProvider()
  const pending = bookings.filter((booking) => booking.status === 'pending')
  const confirmed = bookings.filter((booking) => booking.status === 'confirmed')
  const bookingEarnings = useMemo(() => earnings.reduce((total, entry) => total + entry.amount, 0), [earnings])
  const chartBars = useMemo(() => {
    const amounts = new Map()
    bookings.forEach((booking) => amounts.set(booking.date, (amounts.get(booking.date) || 0) + 1))
    return [...amounts.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-7).map(([date, value]) => ({
      label: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      value,
    }))
  }, [bookings])

  return (
    <div className="provider-page">
      <ProviderPageHeading
        eyebrow={`${new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })} · Provider workspace`}
        title={<>Welcome back, {provider.ownerName.split(' ')[0]} <span className="provider-title-flower">✿</span></>}
        description="A clear little overview of your centre operations."
        action={<Link className="provider-button" to="/provider/center"><Plus size={16} /> Manage centre</Link>}
      />
      <div className="provider-welcome-card"><span className="provider-welcome-icon"><ChartNoAxesCombined size={19} /></span><div><b>{provider.centerName} · Live workspace</b><p>Keep your centre profile, team, and availability current for families and administrators.</p></div><Link to="/provider/registration">Business profile <ArrowRight size={14} /></Link></div>
      <div className="provider-metrics-grid">
        <ProviderMetricCard label="Total bookings" value={bookings.length.toString().padStart(2, '0')} note="All booking records" icon={CalendarDays} tone="peach" to="/provider/schedule" />
        <ProviderMetricCard label="Pending requests" value={pending.length.toString().padStart(2, '0')} note="Requests to review" icon={Clock3} tone="lavender" to="/provider/requests" />
        <ProviderMetricCard label="Confirmed bookings" value={confirmed.length.toString().padStart(2, '0')} note="Accepted schedule entries" icon={UsersRound} tone="blue" to="/provider/schedule" />
        <ProviderMetricCard label="Booking value" value={formatProviderMoney(bookingEarnings)} note="Confirmed and completed bookings" icon={BadgeIndianRupee} tone="mint" to="/provider/earnings" />
      </div>
      <div className="provider-overview-grid">
        <section className="provider-panel provider-overview-requests">
          <div className="provider-panel-heading"><div><p className="provider-eyebrow">A little follow-up</p><h2>Booking requests</h2></div><Link to="/provider/requests">All requests <ArrowRight size={14} /></Link></div>
          <ProviderBookingTable bookings={pending.slice(0, 3)} showActions={false} />
          <Link className="provider-panel-bottom-link" to="/provider/requests">Review booking requests <ArrowUpRight size={14} /></Link>
        </section>
        <ProviderBarChart title="Bookings by date" subtitle="Recent activity" bars={chartBars.length ? chartBars : [{ label: 'No bookings', value: 0 }]} label="Booking count by date" />
      </div>
      <div className="provider-overview-grid provider-overview-bottom">
        <section className="provider-panel provider-quick-status">
          <div className="provider-panel-heading"><div><p className="provider-eyebrow">Profile health</p><h2>Centre at a glance</h2></div><Link to="/provider/center">Edit centre <ArrowRight size={14} /></Link></div>
          <div className="provider-status-row"><span>Verification</span><ProviderStatus status={provider.verification} /></div>
          <div className="provider-status-row"><span>CCTV safety status</span><Link className="provider-status-row-link" to="/provider/cctv">{cctv?.verificationStatus === 'approved' ? 'Verified' : cctv?.verificationStatus === 'pending' ? 'Pending review' : cctv?.verificationStatus === 'rejected' ? 'Needs changes' : 'Configure CCTV'} · Manage</Link></div>
          <div className="provider-status-row"><span>Caregivers enabled</span><Link className="provider-status-row-link" to="/provider/caregivers">{caregivers.filter((caregiver) => caregiver.enabled).length} · Manage team</Link></div>
          <div className="provider-status-row"><span>Daily child capacity</span><b>{center?.capacity || 0} little ones</b></div>
          <p className="provider-review-feedback">{provider.feedback}</p>
        </section>
        <section className="provider-setup-card">
          <div className="provider-setup-sparkle">✿</div><p className="provider-eyebrow">Your next little step</p><h2>Ready to make an update?</h2><p>Carefully curated centre details help families understand what makes your place special.</p>
          <Link className="provider-button provider-button-soft" to="/provider/availability">Review availability <ArrowRight size={14} /></Link>
        </section>
      </div>
    </div>
  )
}
