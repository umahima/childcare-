import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, List, LayoutGrid } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderStatus from '../components/ProviderStatus.jsx'
import { useProvider } from '../useProvider.js'
import { formatProviderDate, formatProviderMoney, formatProviderTime } from '../providerUtils.js'

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function BookingSchedule() {
  const { bookings } = useProvider()
  const [view, setView] = useState('calendar')
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const confirmed = useMemo(() => bookings.filter((booking) => booking.status === 'confirmed').sort((a, b) => a.date.localeCompare(b.date)), [bookings])
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1)
  const dayOffset = (firstDay.getDay() + 6) % 7
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((dayOffset + dayCount) / 7) * 7 }, (_, index) => {
    const day = index - dayOffset + 1
    return day > 0 && day <= dayCount ? day : null
  })
  const monthLabel = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  function moveMonth(amount) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  function bookingsForDay(day) {
    if (!day) return []
    const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return confirmed.filter((booking) => booking.date === key)
  }

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="A little look ahead" title="Booking schedule" description="Browse confirmed bookings by month or in a simple list." action={<span className="provider-demo-caption"><i /> Confirmed bookings</span>} />
      <section className="provider-panel provider-schedule-panel">
        <div className="provider-schedule-toolbar"><div className="provider-month-nav"><button className="provider-icon-action" type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></button><h2>{monthLabel}</h2><button className="provider-icon-action" type="button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={17} /></button></div><div className="provider-view-toggle" role="group" aria-label="Schedule view"><button type="button" className={view === 'calendar' ? 'provider-view-active' : ''} onClick={() => setView('calendar')}><LayoutGrid size={14} /> Calendar</button><button type="button" className={view === 'list' ? 'provider-view-active' : ''} onClick={() => setView('list')}><List size={14} /> List</button></div></div>
        {view === 'calendar' ? <div className="provider-calendar">
          {weekDays.map((day) => <div className="provider-calendar-weekday" key={day}>{day}</div>)}
          {cells.map((day, index) => {
            const dayBookings = bookingsForDay(day)
            const isToday = day === new Date().getDate() && month.getMonth() === new Date().getMonth() && month.getFullYear() === new Date().getFullYear()
            return <div key={`${day || 'blank'}-${index}`} className={`provider-calendar-cell${day ? '' : ' provider-calendar-blank'}${isToday ? ' provider-calendar-today' : ''}`} aria-label={day ? `${monthLabel} ${day}` : undefined}>
              {day && <><span className="provider-calendar-date">{day}</span>{dayBookings.map((booking) => <div className="provider-calendar-event" key={booking.id}><b>{formatProviderTime(booking.start)}</b><span>{booking.child} · {booking.parent}</span></div>)}</>}
            </div>
          })}
        </div> : <div className="provider-schedule-list">{confirmed.length ? confirmed.map((booking) => <article key={booking.id}><span className="provider-calendar-tile"><small>{formatProviderDate(booking.date, { month: 'short' })}</small><b>{new Date(`${booking.date}T00:00:00`).getDate()}</b></span><div><b>{booking.child} · {booking.parent}</b><p>{booking.service} · {formatProviderTime(booking.start)}–{formatProviderTime(booking.end)}</p></div><ProviderStatus status={booking.status} /><strong>{formatProviderMoney(booking.amount)}</strong></article>) : <div className="provider-empty-state"><CalendarDays size={22} /><b>No confirmed bookings</b><span>Accepted booking requests will appear here.</span></div>}</div>}
      </section>
      <p className="provider-form-footnote">Calendar entries come from accepted booking requests with server-side capacity reservations.</p>
    </div>
  )
}
