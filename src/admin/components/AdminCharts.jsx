import { useMemo, useState } from 'react'
import { formatAdminCurrency } from '../adminUtils.js'

export const bookingStatuses = [
  { key: 'pending', label: 'Pending', color: '#e2825b' },
  { key: 'confirmed', label: 'Confirmed', color: '#5588b8' },
  { key: 'rejected', label: 'Rejected', color: '#bd766b' },
  { key: 'cancelled', label: 'Cancelled', color: '#8b72b5' },
  { key: 'completed', label: 'Completed', color: '#26466d' },
]

export function getBookingStatusCounts(bookings) {
  return bookingStatuses.reduce((counts, status) => {
    counts[status.key] = bookings.filter((booking) => booking.status === status.key).length
    return counts
  }, {})
}

export function AdminStatusDonut({ counts, total, amount, label = 'Bookings by status' }) {
  const [selected, setSelected] = useState('')
  const sum = bookingStatuses.reduce((value, status) => value + (counts[status.key] || 0), 0)
  const circumference = 2 * Math.PI * 45
  let offset = 0
  const selectedStatus = bookingStatuses.find((status) => status.key === selected)
  const displayedCount = selectedStatus ? counts[selected] || 0 : total ?? sum

  return (
    <div className="admin-donut-layout">
      <div className="admin-donut-visual">
        <svg className="admin-donut-svg" viewBox="0 0 120 120" role="img" aria-label={`${label}: ${sum} bookings across all five statuses`}>
          <circle cx="60" cy="60" r="45" fill="none" stroke="#eaeef4" strokeWidth="17" />
          {bookingStatuses.map((status) => {
            const count = counts[status.key] || 0
            const length = sum ? (count / sum) * circumference : 0
            const currentOffset = offset
            offset += length
            if (!count) return null
            return <circle key={status.key} cx="60" cy="60" r="45" fill="none" stroke={status.color} strokeWidth={selected && selected !== status.key ? 11 : 17} strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-currentOffset} transform="rotate(-90 60 60)" className="admin-donut-segment" />
          })}
          <text x="60" y="56" textAnchor="middle" className="admin-donut-total">{displayedCount}</text>
          <text x="60" y="70" textAnchor="middle" className="admin-donut-caption">{selectedStatus ? selectedStatus.label : 'bookings'}</text>
        </svg>
      </div>
      <div className="admin-donut-legend" aria-label="Filter by booking status">
        {bookingStatuses.map((status) => (
          <button className={`admin-legend-button${selected === status.key ? ' is-selected' : ''}`} type="button" key={status.key} aria-pressed={selected === status.key} onClick={() => setSelected((current) => current === status.key ? '' : status.key)}>
            <span className="admin-legend-swatch" style={{ backgroundColor: status.color }} />
            <span>{status.label}</span>
            <b>{counts[status.key] || 0}</b>
          </button>
        ))}
        {amount !== undefined && <div className="admin-legend-total"><span>Demo amount</span><b>{formatAdminCurrency(amount)}</b></div>}
      </div>
    </div>
  )
}

export function AdminMonthlyBookingChart({ bookings, selectedStatus = '' }) {
  const months = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`
      return {
        key,
        label: new Intl.DateTimeFormat('en', { month: 'short' }).format(monthDate),
        year: String(monthDate.getFullYear()).slice(-2),
      }
    })
  }, [])
  const points = useMemo(() => months.map((month) => {
    const monthBookings = bookings.filter((booking) => typeof booking.careDate === 'string' && booking.careDate.slice(0, 7) === month.key)
    return {
      ...month,
      counts: bookingStatuses.reduce((counts, status) => {
        counts[status.key] = monthBookings.filter((booking) => booking.status === status.key).length
        return counts
      }, {}),
    }
  }), [bookings, months])
  const max = Math.max(1, ...points.map((point) => bookingStatuses.reduce((sum, status) => sum + (selectedStatus ? (status.key === selectedStatus ? point.counts[status.key] : 0) : point.counts[status.key]), 0)))
  const chartHeight = 178
  const chartTop = 13
  const baseY = 201
  const barWidth = 34
  const slot = 82
  const chartWidth = 6 * slot + 8
  const gridValues = [0, Math.ceil(max / 3), Math.ceil((max * 2) / 3), max].filter((value, index, list) => list.indexOf(value) === index)

  return (
    <div className="admin-monthly-chart-wrap">
      <svg className="admin-monthly-chart" viewBox={`0 0 ${chartWidth} 232`} role="img" aria-label={`Monthly sample booking counts for the last six months${selectedStatus ? `, ${selectedStatus} status` : ', all statuses'}`}>
        {gridValues.map((value) => {
          const y = baseY - (value / max) * chartHeight
          return <g key={value}><line x1="30" y1={y} x2={chartWidth - 8} y2={y} className="admin-chart-gridline" /><text x="23" y={y + 3} textAnchor="end" className="admin-chart-axis">{value}</text></g>
        })}
        {points.map((point, index) => {
          let stackedHeight = 0
          const x = 40 + index * slot
          const statuses = selectedStatus ? bookingStatuses.filter((status) => status.key === selectedStatus) : bookingStatuses
          return <g key={point.key}>
            {statuses.map((status) => {
              const count = point.counts[status.key] || 0
              const height = (count / max) * chartHeight
              const y = baseY - stackedHeight - height
              stackedHeight += height
              if (!count) return null
              return <rect key={status.key} x={x} y={y} width={barWidth} height={height} rx="3" fill={status.color}><title>{`${point.label} '${point.year} · ${status.label}: ${count}`}</title></rect>
            })}
            <text x={x + barWidth / 2} y="218" textAnchor="middle" className="admin-chart-month">{`${point.label} '${point.year}`}</text>
          </g>
        })}
        <line x1="30" y1={baseY} x2={chartWidth - 8} y2={baseY} className="admin-chart-baseline" />
      </svg>
      <div className="admin-chart-range-label">Six-month view · service date</div>
    </div>
  )
}
