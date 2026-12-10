import { useMemo, useState } from 'react'
import { ArrowDownToLine, BadgeIndianRupee, CalendarDays, CircleHelp } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderStatus from '../components/ProviderStatus.jsx'
import ProviderBarChart from '../components/ProviderBarChart.jsx'
import ProviderMetricCard from '../components/ProviderMetricCard.jsx'
import { useProvider } from '../useProvider.js'
import { formatProviderDate, formatProviderMoney } from '../providerUtils.js'
import { providerDateOffset } from '../providerData.js'

function subtractDays(date, days) {
  const value = new Date(`${date}T00:00:00`)
  value.setDate(value.getDate() - days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

export default function EarningsPage() {
  const { earnings } = useProvider()
  const [period, setPeriod] = useState('30')
  const cutoff = period === '30' ? subtractDays(providerDateOffset(0), 30) : period === '7' ? subtractDays(providerDateOffset(0), 7) : ''
  const visible = useMemo(() => earnings.filter((entry) => !cutoff || entry.date >= cutoff).sort((a, b) => b.date.localeCompare(a.date)), [earnings, cutoff])
  const estimatedTotal = visible.reduce((total, entry) => total + entry.amount, 0)
  const chartBars = visible.slice(0, 7).reverse().map((entry) => ({ label: formatProviderDate(entry.date, { day: 'numeric', month: 'short' }), value: entry.amount }))

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="A simple snapshot" title="Booking value" description="Review confirmed and completed booking amounts. This is a gross booking summary, not a payout statement." />
      <div className="provider-earnings-metrics">
        <ProviderMetricCard label="Booking value" value={formatProviderMoney(estimatedTotal)} note="Confirmed/completed bookings" icon={BadgeIndianRupee} tone="mint" />
        <ProviderMetricCard label="Booking entries" value={visible.length.toString().padStart(2, '0')} note="Current booking records" icon={CalendarDays} tone="peach" />
      </div>
      <ProviderBarChart title="Date-wise booking value" subtitle="Confirmed and completed" bars={chartBars.length ? chartBars : [{ label: 'No entries', value: 0 }]} color="peach" label="Booking value by date" />
      <section className="provider-panel provider-earnings-table-panel">
        <div className="provider-panel-heading"><div><p className="provider-eyebrow">Booking amount summary</p><h2>Booking entries</h2></div><label className="provider-period-select"><span>Show</span><select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Earnings date range"><option value="7">Past 7 days</option><option value="30">Past 30 days</option><option value="all">All bookings</option></select></label></div>
        <div className="provider-table-wrap"><table className="provider-table"><thead><tr><th>Date</th><th>Description</th><th>Reference</th><th>Amount</th><th>Type</th></tr></thead><tbody>{visible.map((entry) => <tr key={entry.id}><td>{formatProviderDate(entry.date)}</td><td><b>{entry.description}</b></td><td>{entry.bookingId}</td><td className="provider-table-amount">{formatProviderMoney(entry.amount)}</td><td><ProviderStatus status={entry.status} /></td></tr>)}</tbody></table>
          {!visible.length && <div className="provider-empty-state"><CalendarDays size={21} /><b>No booking entries in this range</b><span>Try a longer date range.</span></div>}
        </div>
        <div className="provider-earnings-total"><span>Total booking value</span><b>{formatProviderMoney(estimatedTotal)}</b></div>
      </section>
      <div className="provider-inline-notice"><CircleHelp size={16} /><span>Booking value is derived from accepted and completed requests. Payouts and settlements require a payment provider.</span></div>
    </div>
  )
}
