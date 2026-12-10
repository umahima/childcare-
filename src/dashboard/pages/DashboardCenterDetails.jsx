import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BadgeCheck, Calendar, CalendarDays, Camera, Check, ChevronLeft, Clock3, EyeOff, Lock, MapPin, Moon, ShieldCheck, Sun, UsersRound } from 'lucide-react'
import { apiErrorMessage } from '../../api/http.js'
import { useDashboard } from '../DashboardContext.jsx'
import DashPageHeading from '../components/DashPageHeading.jsx'

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function DashboardCenterDetails() {
  const { centerId } = useParams()
  const navigate = useNavigate()
  const { loadCenter } = useDashboard()
  const [center, setCenter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    loadCenter(centerId)
      .then((result) => { if (active) setCenter(result) })
      .catch((requestError) => { if (active) setError(apiErrorMessage(requestError, 'Could not load this center.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [centerId, loadCenter])

  if (loading) return <div className="dash-empty-state" role="status"><h2>Loading center details…</h2></div>
  if (error || !center) return <div className="dash-empty-state"><h2>Center details unavailable</h2><p>{error || 'This center is not available in the approved directory.'}</p><Link className="dash-button" to="/dashboard/centers"><ChevronLeft size={15} /> Back to centers</Link></div>

  const activeDays = center.availability.filter((day) => day.active)
  const openDays = activeDays.map((day) => `${days[day.dayOfWeek]} ${day.startTime}–${day.endTime}`)
  const prices = center.plans.filter((plan) => plan.price > 0)

  return (
    <div className="dash-page">
      <Link className="dash-back-link" to="/dashboard/centers"><ChevronLeft size={15} /> Back to center search</Link>
      <DashPageHeading eyebrow="Approved center profile" title={center.name} description={<><MapPin size={14} /> {center.address}, {center.city} {center.pinCode}</>} action={<button className="dash-button" type="button" onClick={() => navigate(`/dashboard/bookings/new?center=${center.id}`)}><CalendarDays size={15} /> Request care</button>} />
      <div className="dash-detail-gallery dash-live-detail-gallery">
        <div className="dash-detail-main-image dash-live-image-placeholder"><span>{center.name.slice(0, 1)}</span><p>Center photos have not been provided.</p></div>
      </div>
      <div className="dash-center-detail-grid">
        <div className="dash-center-detail-main">
          <section className="dash-panel dash-detail-about"><div><p className="dash-eyebrow">About this center</p><h2>{center.city}</h2><p>{center.description || 'The provider has not added a description.'}</p></div><span className="dash-sample-pill"><BadgeCheck size={14} /> Admin approved</span></section>
          <section className="dash-panel dash-detail-info">
            <div className="dash-panel-heading"><div><p className="dash-eyebrow">Center information</p><h2>At a glance</h2></div></div>
            <div className="dash-detail-facts">
              <article><Clock3 /><div><b>Operating hours</b><span>{center.open247 ? '24 hours, every day' : `${activeDays.length} active days`}</span></div></article>
              <article><UsersRound /><div><b>Age groups</b><span>{center.ages.join(' · ') || 'Not specified'}</span></div></article>
              <article><MapPin /><div><b>Address</b><span>{center.address}, {center.city} {center.pinCode}</span></div></article>
              <article><UsersRound /><div><b>Maximum capacity</b><span>{center.capacity}</span></div></article>
            </div>
            <div className="dash-service-chips">{center.serviceTypes.map((service) => <span key={service}>{service.toLowerCase().includes('night') ? <Moon size={13} /> : <Sun size={13} />}{service}</span>)}</div>
          </section>
          <section className="dash-panel dash-detail-info">
            <div className="dash-panel-heading"><div><p className="dash-eyebrow">Published schedule</p><h2>Operating days</h2></div></div>
            {center.open247 ? <p>This center lists 24×7 operating hours.</p> : openDays.length ? <ul className="dash-center-hours-list">{openDays.map((day) => <li key={day}>{day}</li>)}</ul> : <p>The provider has not published operating hours.</p>}
            <p className="dash-fine-print">This is the center’s published schedule, not real-time slot availability. Booking requests are checked against capacity by the server.</p>
          </section>
          <section className="dash-panel dash-detail-caregivers"><div className="dash-panel-heading"><div><p className="dash-eyebrow">Staff information</p><h2>Caregiver profiles</h2></div></div><p>Caregiver records are not yet available in the live platform.</p></section>
          <section className="dash-panel dash-detail-safety">
            <div className="dash-panel-heading"><div><p className="dash-eyebrow">Review status</p><h2>Safety &amp; policies</h2></div><ShieldCheck size={20} /></div>
            <div className="dash-safety-callout"><ShieldCheck size={18} /><div><b>Provider and center approved</b><p>The account and center passed the platform’s current admin review. This is not a government certification or a substitute for checking the center and its safety procedures in person.</p></div></div>
            <ul><li><Check size={14} /> Booking access is limited to approved centers<small>Platform status</small></li></ul>
          </section>

          <section className="dash-panel dash-detail-safety">
            <div className="dash-panel-heading">
              <div>
                <p className="dash-eyebrow">Verified CCTV safety info</p>
                <h2>CCTV installation &amp; coverage</h2>
              </div>
              <Camera size={20} />
            </div>

            {center.cctv?.verified ? (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c4e3d2] bg-[#e6f3ec] p-3 text-[#246642]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <BadgeCheck size={15} />
                    {center.cctv.cctvInstalled ? 'Admin-Verified CCTV Installed' : 'Verified · No CCTV Installed'}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#26466d]">
                    {center.cctv.liveMonitoringStatus || 'Coming Soon – Live CCTV Monitoring'}
                  </span>
                </div>

                {center.cctv.cctvInstalled ? (
                  <div className="space-y-3 rounded-xl border border-[#e3e7ee] bg-[#fafbfd] p-3.5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Availability</span>
                        <b className="capitalize text-[#1d2d42]">{center.cctv.availabilityStatus}</b>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Working status</span>
                        <b className="capitalize text-[#1d2d42]">{String(center.cctv.workingStatus || '').replace('_', ' ')}</b>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Camera count</span>
                        <b className="text-[#1d2d42]">{center.cctv.cameraCount} cameras</b>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#7c8999]">Last inspection</span>
                        <b className="inline-flex items-center gap-1 text-[#1d2d42]">
                          <Calendar size={12} /> {center.cctv.lastInspectionDate || 'Recorded'}
                        </b>
                      </div>
                    </div>

                    {center.cctv.coverageAreas?.length > 0 && (
                      <div>
                        <span className="mb-1.5 block text-[10px] uppercase tracking-wider text-[#7c8999]">
                          Verified shared coverage areas
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {center.cctv.coverageAreas.map((area) => (
                            <span key={area} className="rounded-md border border-[#d6e0ec] bg-white px-2.5 py-1 text-[11px] font-medium text-[#26466d]">
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {center.cctv.description && (
                      <p className="border-t border-[#e7ebf1] pt-2 text-xs leading-relaxed text-[#526275]">
                        {center.cctv.description}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#526275]">
                    {center.cctv.description || 'This centre has verified that CCTV cameras are not installed on the premises.'}
                  </p>
                )}

                <div className="flex items-start gap-2 rounded-lg border border-[#e7dcd4] bg-[#fdf7f3] p-3 text-[11px] text-[#625753]">
                  <Lock size={14} className="mt-0.5 shrink-0 text-[#d97852]" />
                  <span>{center.cctv.privacyNotice}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-xl border border-dashed border-[#dce3ec] bg-[#fafbfd] p-4 text-xs text-[#667487]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="inline-flex items-center gap-1.5 text-[#1d2d42]">
                    <EyeOff size={14} /> CCTV details not verified yet
                  </b>
                  <span className="rounded-full bg-[#fae6dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#9e492c]">
                    Coming Soon – Live CCTV Monitoring
                  </span>
                </div>
                <p>
                  Parents can only view CCTV information once verified by Little Steps admin. Contact the centre directly for current camera details.
                </p>
              </div>
            )}
          </section>
        </div>
        <aside className="dash-center-detail-aside">
          <section className="dash-panel dash-detail-pricing"><p className="dash-eyebrow">Provider-submitted pricing</p><h2>Plans &amp; rates</h2><p className="dash-fine-print">Confirm the final price and terms directly with the provider.</p>{prices.length ? prices.map((plan) => <div className="dash-price-row" key={plan.name}><span>{plan.name}</span><b>₹{plan.price}<small>{plan.name === 'Hourly care' ? '/ hour' : plan.name === 'Full day' ? '/ day' : '/ month'}</small></b></div>) : <p>No prices have been published.</p>}</section>
          <section className="dash-panel dash-detail-slots"><div className="dash-panel-heading"><div><p className="dash-eyebrow">Next step</p><h2>Request a booking</h2></div><CalendarDays size={17} /></div><p>Choose your child, care plan, and preferred date. The provider will respond to your request.</p><button className="dash-button dash-button-full" type="button" onClick={() => navigate(`/dashboard/bookings/new?center=${center.id}`)}>Create request <ChevronLeft size={15} /></button></section>
        </aside>
      </div>
    </div>
  )
}
