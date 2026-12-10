import { useMemo } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Clock3,
  Heart,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDashboard } from '../DashboardContext.jsx'
import { getBookingDateTime, formatDate, formatTime } from '../dashboardUtils.js'
import DashPageHeading from '../components/DashPageHeading.jsx'
import StatusPill from '../components/StatusPill.jsx'

export default function DashboardOverview() {
  const { profile, children, bookings, notifications, reviews } = useDashboard()
  const today = new Date()
  const upcoming = useMemo(() => bookings
    .filter((booking) => ['pending', 'confirmed'].includes(booking.status) && getBookingDateTime(booking) >= today)
    .sort((a, b) => getBookingDateTime(a) - getBookingDateTime(b))
    .slice(0, 3), [bookings])
  const pendingCount = bookings.filter((booking) => booking.status === 'pending').length
  const unreadCount = notifications.filter((notification) => !notification.read).length
  return (
    <div className="dash-page">
      <DashPageHeading
        eyebrow={`${new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })} · Your little corner`}
        title={<>Good afternoon, {profile.name.split(' ')[0]} <span className="dash-title-sparkle">✿</span></>}
        description="Here’s a little look at what’s happening with your care plans."
        action={<Link className="dash-button" to="/dashboard/bookings/new"><Plus size={16} /> Create a booking</Link>}
      />
      <div className="dash-overview-notice"><Sparkles size={16} /><p><b>A gentle reminder</b><span>Take your time exploring care. Every family’s next step looks a little different.</span></p><Heart size={16} /></div>

      <div className="dash-metrics-grid">
        <article className="dash-metric-card metric-peach"><div className="dash-metric-top"><span>Upcoming bookings</span><span className="dash-metric-icon"><CalendarDays size={17} /></span></div><b>{bookings.filter((booking) => ['pending', 'confirmed'].includes(booking.status) && getBookingDateTime(booking) >= today).length.toString().padStart(2, '0')}</b><p><span className="metric-dot" /> Next little day, {upcoming[0] ? formatDate(upcoming[0].date, { day: 'numeric', month: 'short' }) : 'whenever you are ready'}</p><Link to="/dashboard/bookings">View all bookings <ArrowUpRight size={13} /></Link></article>
        <article className="dash-metric-card metric-lavender"><div className="dash-metric-top"><span>Pending requests</span><span className="dash-metric-icon"><Clock3 size={17} /></span></div><b>{pendingCount.toString().padStart(2, '0')}</b><p><span className="metric-dot" /> Awaiting provider response</p><Link to="/dashboard/bookings">Check your requests <ArrowUpRight size={13} /></Link></article>
        <article className="dash-metric-card metric-blue"><div className="dash-metric-top"><span>Your little ones</span><span className="dash-metric-icon"><Heart size={17} /></span></div><b>{children.length.toString().padStart(2, '0')}</b><p><span className="metric-dot" /> {children.map((child) => child.name.split(' ')[0]).join(' & ') || 'Add a child profile'}</p><Link to="/dashboard/children">Manage child profiles <ArrowUpRight size={13} /></Link></article>
        <article className="dash-metric-card metric-mint"><div className="dash-metric-top"><span>Updates &amp; reviews</span><span className="dash-metric-icon"><Bell size={17} /></span></div><b>{unreadCount.toString().padStart(2, '0')}</b><p><span className="metric-dot" /> {reviews.length} submitted review{reviews.length === 1 ? '' : 's'}</p><Link to="/dashboard/notifications">View updates <ArrowUpRight size={13} /></Link></article>
      </div>

      <div className="dash-overview-grid">
        <section className="dash-panel dash-upcoming-panel">
          <div className="dash-panel-heading"><div><p className="dash-eyebrow">On the calendar</p><h2>Upcoming bookings</h2></div><Link to="/dashboard/bookings">All bookings <ArrowRight size={14} /></Link></div>
          {upcoming.length ? <div className="dash-upcoming-list">{upcoming.map((booking) => (
            <article className="dash-upcoming-item" key={booking.id}>
              <span className="dash-calendar-tile"><small>{formatDate(booking.date, { month: 'short' })}</small><b>{new Date(`${booking.date}T00:00:00`).getDate()}</b></span>
              <div className="dash-upcoming-copy"><b>{booking.centerName}</b><p>{booking.childName} · {booking.startTime ? `${formatTime(booking.startTime)}–${formatTime(booking.endTime)}` : `${booking.plan} care`}</p></div>
              <StatusPill status={booking.status} />
            </article>
          ))}</div> : <div className="dash-inline-empty"><CalendarDays size={19} /><p>No upcoming bookings yet. Explore a centre when you’re ready.</p></div>}
          <Link className="dash-panel-bottom-link" to="/dashboard/centers"><Plus size={15} /> Find a little place to begin</Link>
        </section>

        <section className="dash-panel dash-activity-panel">
          <div className="dash-panel-heading"><div><p className="dash-eyebrow">Your week at a glance</p><h2>Care activity</h2></div><span className="dash-review-heading-icon"><TrendingUp size={17} /></span></div>
          <div className="dash-inline-empty"><TrendingUp size={20} /><p>{bookings.length} booking request{bookings.length === 1 ? '' : 's'} recorded. Provider responses and payment status are tracked under My bookings.</p></div>
        </section>
      </div>

      <div className="dash-overview-grid dash-bottom-grid">
        <section className="dash-panel dash-recent-panel">
          <div className="dash-panel-heading"><div><p className="dash-eyebrow">Little updates</p><h2>Recent activity</h2></div><Link to="/dashboard/notifications">View all <ArrowRight size={14} /></Link></div>
          {notifications.length ? <div className="dash-upcoming-list">{notifications.slice(0, 3).map((notification) => <article className="dash-upcoming-item" key={notification.id}><span className="dash-metric-icon"><Bell size={15} /></span><div className="dash-upcoming-copy"><b>{notification.title}</b><p>{notification.message}</p></div></article>)}</div> : <div className="dash-inline-empty"><Bell size={19} /><p>No account updates yet.</p></div>}
        </section>
        <section className="dash-panel dash-discover-panel"><div className="discover-art"><span>✿</span><i /><b>♡</b></div><p className="dash-eyebrow">A little discovery</p><h2>Still finding your fit?</h2><p>Browse approved centers and compare posted hours, care types, and prices.</p><Link className="dash-button dash-button-soft" to="/dashboard/centers">Explore centres <ArrowRight size={14} /></Link><div className="discover-stats"><span>Approved center directory</span><span>{children.length} little {children.length === 1 ? 'one' : 'ones'}</span></div></section>
      </div>
    </div>
  )
}
