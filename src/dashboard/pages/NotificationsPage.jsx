import { Bell, Check } from 'lucide-react'
import DashPageHeading from '../components/DashPageHeading.jsx'
import { useDashboard } from '../DashboardContext.jsx'

export default function NotificationsPage() {
  const { notifications, markNotificationRead } = useDashboard()
  return <div className="dash-page"><DashPageHeading eyebrow="Little updates, all together" title="Notifications" description="Booking, account, and review updates." /><section className="dash-panel dash-notifications-list">{notifications.length ? notifications.map((item) => <article key={item.id} className={item.read ? '' : 'dash-notification-unread'}><Bell size={18} /><div><b>{item.title}</b><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString('en-IN')}</small></div>{!item.read && <button className="dash-button dash-button-outline" type="button" onClick={() => markNotificationRead(item.id)}><Check size={14} /> Read</button>}</article>) : <div className="dash-empty-state"><span><Bell size={22} /></span><h2>No notifications yet</h2><p>Updates to your bookings will appear here.</p></div>}</section></div>
}
