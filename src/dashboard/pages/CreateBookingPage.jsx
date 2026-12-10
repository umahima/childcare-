import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Clock3, Info, ShieldCheck, Sparkles } from 'lucide-react'
import { apiErrorMessage } from '../../api/http.js'
import { useDashboard } from '../DashboardContext.jsx'
import { dateOffset } from '../data/demoData.js'
import DashPageHeading from '../components/DashPageHeading.jsx'

function hoursBetween(start, end) {
  const [startHour, startMinute] = start.split(':').map(Number)
  const [endHour, endMinute] = end.split(':').map(Number)
  return (endHour * 60 + endMinute - (startHour * 60 + startMinute)) / 60
}

function offsetDate(baseDate, days) {
  const date = baseDate ? new Date(`${baseDate}T00:00:00`) : new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function CreateBookingPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { children, centers, searchCenters, centersLoading, createBooking } = useDashboard()
  const [centerId, setCenterId] = useState(params.get('center') || '')
  const [childId, setChildId] = useState(children[0]?.id || '')
  const [date, setDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('13:00')
  const [plan, setPlan] = useState('Hourly')
  const [service, setService] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!centers.length) searchCenters().catch(() => {})
  }, [centers.length, searchCenters])

  const center = centers.find((item) => item.id === centerId)
  const child = children.find((item) => item.id === childId)
  const selectedPlan = center?.plans.find((item) => plan === 'Daily'
    ? item.name === 'Full day'
    : item.name.toLowerCase().startsWith(plan.toLowerCase()))
  const schedule = center?.availability.find((item) => item.active && date && item.dayOfWeek === new Date(`${date}T00:00:00`).getDay())
  const estimatedPrice = useMemo(() => {
    if (!selectedPlan) return 0
    return plan === 'Hourly' ? Math.ceil(hoursBetween(startTime, endTime)) * selectedPlan.price : selectedPlan.price
  }, [selectedPlan, plan, startTime, endTime])
  const availablePlans = center?.plans.filter((item) => item.price > 0) || []

  useEffect(() => {
    if (center?.serviceTypes.length && !center.serviceTypes.includes(service)) setService(center.serviceTypes[0])
  }, [center, service])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!event.currentTarget.reportValidity()) return
    if (!center || !child) {
      setError('Choose an approved center and a child profile to continue.')
      return
    }
    if (!selectedPlan) {
      setError('This center has not published a price for the selected care plan.')
      return
    }
    if (date < dateOffset(0)) {
      setError('Choose today or a future date.')
      return
    }
    if (plan === 'Hourly') {
      if (!schedule) {
        setError('This center is not scheduled to open on the selected date.')
        return
      }
      if (new Date(`${date}T${startTime}:00`).getTime() <= Date.now()) {
        setError('Choose a start time that is still in the future.')
        return
      }
      if (hoursBetween(startTime, endTime) < 1 || hoursBetween(startTime, endTime) > 12) {
        setError('Hourly care must be between 1 and 12 hours.')
        return
      }
    } else if (plan === 'Monthly') {
      if (!endDate || endDate < offsetDate(date, 27) || endDate > offsetDate(date, 30)) {
        setError('Choose an end date that creates a 28–31 day monthly plan.')
        return
      }
    }

    setSaving(true)
    try {
      await createBooking({
        centerId: center.id,
        centerName: center.name,
        childId: child.id,
        childName: child.name,
        date,
        endDate: plan === 'Monthly' ? endDate : date,
        startTime: plan === 'Hourly' ? startTime : '',
        endTime: plan === 'Hourly' ? endTime : '',
        plan,
        service,
      })
      navigate('/dashboard/bookings')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not send this booking request.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dash-page">
      <Link to="/dashboard/bookings" className="dash-back-link"><ArrowLeft size={15} /> Back to bookings</Link>
      <DashPageHeading eyebrow="Booking request" title="Create a booking" description="Send your preferred care details to an approved center. The provider must respond before a request is confirmed." />
      {children.length ? <div className="dash-booking-create-layout">
        <form className="dash-panel dash-booking-form" onSubmit={handleSubmit}>
          <div className="dash-form-section-title"><span>01</span><div><h2>Choose your care</h2><p>Select a center and child profile.</p></div></div>
          <label className="dash-field-label">Child profile<select required value={childId} onChange={(event) => setChildId(event.target.value)}><option value="" disabled>Choose a child</option>{children.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="dash-field-label">Daycare center<select required value={centerId} onChange={(event) => setCenterId(event.target.value)}><option value="" disabled>{centersLoading ? 'Loading approved centers…' : 'Choose a center'}</option>{centers.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.city}</option>)}</select></label>
          {center && <label className="dash-field-label">Service<select required value={service} onChange={(event) => setService(event.target.value)}>{center.serviceTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>}
          <label className="dash-field-label">Care plan<select required value={plan} onChange={(event) => setPlan(event.target.value)}><option value="Hourly">Hourly care</option><option value="Daily">Daily care</option><option value="Monthly">Monthly care</option></select></label>
          {!availablePlans.some((item) => (plan === 'Hourly' && item.name === 'Hourly care') || (plan === 'Daily' && item.name === 'Full day') || (plan === 'Monthly' && item.name === 'Monthly')) && center && <p className="dash-form-hint">The selected plan has no provider-published price.</p>}

          <div className="dash-form-section-title dash-second-section"><span>02</span><div><h2>Pick your dates and times</h2><p>Availability and capacity are checked by the server before the request is accepted.</p></div></div>
          <label className="dash-field-label">Start date<input type="date" required min={dateOffset(0)} value={date} onChange={(event) => setDate(event.target.value)} /></label>
          {plan === 'Monthly' && <label className="dash-field-label">End date<input type="date" required min={offsetDate(date, 27)} max={offsetDate(date, 30)} value={endDate} onChange={(event) => setEndDate(event.target.value)} /><small>Monthly care covers 28 to 31 consecutive days.</small></label>}
          {plan === 'Hourly' && <div className="dash-time-fields"><label className="dash-field-label">Start time<input type="time" required step="900" min={schedule?.startTime} max={schedule?.endTime} value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label><label className="dash-field-label">End time<input type="time" required step="900" min={startTime} max={schedule?.endTime} value={endTime} onChange={(event) => setEndTime(event.target.value)} /></label></div>}
          {schedule && plan === 'Hourly' && <p className="dash-form-hint">Center hours on this date: {schedule.startTime}–{schedule.endTime}. Final capacity is confirmed when the provider reviews the request.</p>}
          <div className="dash-form-error" role="alert" hidden={!error}>{error}</div>
          <button type="submit" className="dash-button dash-button-full" disabled={saving || centersLoading}><CalendarDays size={16} /> {saving ? 'Sending request…' : 'Send booking request'}</button>
          <p className="dash-form-disclaimer"><ShieldCheck size={14} /> A request is not a confirmed booking. No payment is collected through this page.</p>
        </form>

        <aside className="dash-booking-aside">
          <section className="dash-panel dash-booking-summary"><p className="dash-eyebrow">Request summary</p><h2>Care details</h2>{center ? <><div className="dash-summary-center"><div className="dash-summary-image-placeholder" aria-hidden="true">{center.name.slice(0, 1)}</div><span><b>{center.name}</b><small>{center.area}, {center.city}</small></span></div><div className="dash-summary-line"><span>Child</span><b>{child?.name || 'Choose a child'}</b></div><div className="dash-summary-line"><span>Selected date</span><b>{date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Choose a date'}</b></div>{plan === 'Monthly' && <div className="dash-summary-line"><span>End date</span><b>{endDate || 'Choose an end date'}</b></div>}<div className="dash-summary-line"><span>Care plan</span><b>{plan} care</b></div><div className="dash-summary-total"><span>Provider-published price</span><b>₹{estimatedPrice.toLocaleString('en-IN')}</b></div><small className="dash-estimate-note">Final amount and availability are validated by the server.</small></> : <div className="dash-summary-placeholder"><Sparkles size={20} /><p>Choose an approved center to review its published rates.</p><Link to="/dashboard/centers">Explore centers <ArrowLeft size={13} /></Link></div>}</section>
          <div className="dash-booking-policy"><span><Clock3 size={16} /></span><p><b>How requests work</b><small>The provider must accept the request before it becomes confirmed. You can cancel pending or confirmed requests from My bookings.</small></p></div>
          <div className="dash-booking-policy policy-peach"><span><Info size={16} /></span><p><b>Capacity protection</b><small>Server-side checks prevent requests outside published hours and center capacity. A conflict may still occur before the provider responds.</small></p></div>
        </aside>
      </div> : <div className="dash-empty-state"><span>♡</span><h2>Add a child profile first</h2><p>A child profile is needed to create a booking request.</p><Link className="dash-button" to="/dashboard/children">Add a child <ArrowLeft size={14} /></Link></div>}
    </div>
  )
}
