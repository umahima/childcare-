import { useMemo } from 'react'
import { Activity, CalendarCheck2, ChartNoAxesCombined, Clock3, UsersRound } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderMetricCard from '../components/ProviderMetricCard.jsx'
import ProviderBarChart from '../components/ProviderBarChart.jsx'
import ProviderStatus from '../components/ProviderStatus.jsx'
import { useProvider } from '../useProvider.js'

export default function AnalyticsPage() {
  const { bookings, center } = useProvider()
  const statusCounts = useMemo(() => ({
    pending: bookings.filter((booking) => booking.status === 'pending').length,
    confirmed: bookings.filter((booking) => booking.status === 'confirmed').length,
    rejected: bookings.filter((booking) => booking.status === 'rejected').length,
    completed: bookings.filter((booking) => booking.status === 'completed').length,
  }), [bookings])
  const occupancy = center?.capacity ? Math.min(100, Math.round((statusCounts.confirmed / center.capacity) * 100)) : 0
  const statusBars = [
    { label: 'Pending', value: statusCounts.pending },
    { label: 'Confirmed', value: statusCounts.confirmed },
    { label: 'Declined', value: statusCounts.rejected },
    { label: 'Completed', value: statusCounts.completed },
  ]
  const serviceCounts = [
    { label: 'Day care', value: bookings.filter((booking) => booking.service.toLowerCase().includes('day')).length },
    { label: 'Evening', value: bookings.filter((booking) => booking.service.toLowerCase().includes('evening')).length },
    { label: 'Hourly', value: bookings.filter((booking) => booking.plan === 'Hourly').length },
    { label: 'Daily', value: bookings.filter((booking) => booking.plan === 'Daily').length },
  ]

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="Patterns in your data" title="Centre analytics" description="A quick read of live booking volume, request status, and accepted-booking capacity use." action={<span className="provider-demo-caption"><i /> Live booking data</span>} />
      <div className="provider-metrics-grid">
        <ProviderMetricCard label="Total bookings" value={bookings.length.toString().padStart(2, '0')} note="All statuses" icon={CalendarCheck2} tone="blue" />
        <ProviderMetricCard label="Pending requests" value={statusCounts.pending.toString().padStart(2, '0')} note="Awaiting provider action" icon={Clock3} tone="lavender" />
        <ProviderMetricCard label="Confirmed bookings" value={statusCounts.confirmed.toString().padStart(2, '0')} note="Accepted schedule entries" icon={UsersRound} tone="peach" />
        <ProviderMetricCard label="Booking-to-capacity" value={`${occupancy}%`} note={`${statusCounts.confirmed} accepted / ${center?.capacity || 0} capacity`} icon={Activity} tone="mint" />
      </div>
      <div className="provider-analytics-grid"><ProviderBarChart title="Bookings by status" subtitle="Request mix" bars={statusBars} label="Booking count by status" /><ProviderBarChart title="Care type mix" subtitle="Services and plans" bars={serviceCounts} color="blue" label="Booking counts by care type and plan" /></div>
      <section className="provider-panel provider-analytics-note"><div className="provider-panel-icon provider-tone-mint"><ChartNoAxesCombined size={17} /></div><div><h2>How to read this page</h2><p>Counts come from live booking records. The booking-to-capacity ratio is a high-level summary and does not replace per-slot capacity checks, which are enforced by the server.</p><div className="provider-status-row"><span>Pending requests</span><ProviderStatus status="pending" /></div><div className="provider-status-row"><span>Confirmed bookings</span><ProviderStatus status="confirmed" /></div></div></section>
    </div>
  )
}
