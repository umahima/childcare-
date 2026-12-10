import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BadgeCheck, Building2, CalendarDays, Camera, Check, ChevronLeft, ChevronRight, Clock3, Heart, MapPin, ShieldCheck, Star, UsersRound } from 'lucide-react'
import { api, apiErrorMessage } from '../api/http.js'
import { mapCenter } from '../api/centerMappers.js'
import { useAuth } from '../auth/useAuth.js'
import { useNotice } from '../context/NoticeContext.jsx'
import NotFound from './NotFound.jsx'

const weekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function CenterDetails() {
  const { centerId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const showNotice = useNotice()
  const [center, setCenter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setNotFound(false)
    setError('')
    api.get(`/centers/${centerId}`)
      .then(({ data }) => {
        if (active) setCenter(mapCenter(data.center))
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError.response?.status === 404 || requestError.response?.status === 400) {
          setNotFound(true)
        } else {
          setError(apiErrorMessage(requestError, 'Could not load centre details.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [centerId])

  if (notFound) return <NotFound />

  if (loading) {
    return (
      <div className="page-content detail-page">
        <div className="section detail-container">
          <Link className="back-link" to="/find-daycare"><ChevronLeft size={16} /> Back to centres</Link>
          <div className="empty-state">
            <h2>Loading centre details…</h2>
            <p>Fetching verified information from Little Steps.</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !center) {
    return (
      <div className="page-content detail-page">
        <div className="section detail-container">
          <Link className="back-link" to="/find-daycare"><ChevronLeft size={16} /> Back to centres</Link>
          <div className="empty-state">
            <span>!</span>
            <h2>Could not load centre</h2>
            <p>{error || 'Please try again in a moment.'}</p>
            <Link className="button button-outline" to="/find-daycare">Browse centres</Link>
          </div>
        </div>
      </div>
    )
  }

  const images = center.images || []
  const changeImage = (direction) => setActiveImage((current) => (current + direction + images.length) % images.length)

  function handleBookClick() {
    if (user?.role === 'parent') {
      navigate(`/dashboard/bookings/new?center=${center.id}`)
      return
    }
    if (user?.role === 'provider') {
      showNotice('Switch to a parent account to request a childcare booking.')
      return
    }
    showNotice('Sign in as a parent to request a booking at this centre.')
    navigate('/login', { state: { from: { pathname: `/dashboard/bookings/new` } } })
  }

  return (
    <div className="page-content detail-page">
      <div className="section detail-container">
        <Link className="back-link" to="/find-daycare"><ChevronLeft size={16} /> Back to centres</Link>
        <div className="detail-title-row">
          <div>
            <p className="eyebrow"><span /> Verified centre profile</p>
            <h1>{center.name}</h1>
            <p className="detail-location"><MapPin size={17} /> {center.address}{center.city ? `, ${center.city}` : ''}{center.pinCode ? ` — ${center.pinCode}` : ''}</p>
          </div>
          <div className="detail-title-meta">
            <span className="rating"><BadgeCheck size={15} /> {center.verification}</span>
            {center.rating && <span><Star size={14} fill="currentColor" /> {center.rating} ({center.reviews} reviews)</span>}
          </div>
        </div>

        {images.length > 0 ? (
          <div className="gallery">
            <div className="gallery-main">
              <img src={images[activeImage]} alt={`${center.name} gallery, image ${activeImage + 1}`} />
              <button className="gallery-arrow gallery-prev" aria-label="Previous image" onClick={() => changeImage(-1)}><ChevronLeft size={20} /></button>
              <button className="gallery-arrow gallery-next" aria-label="Next image" onClick={() => changeImage(1)}><ChevronRight size={20} /></button>
              <span className="gallery-counter">{activeImage + 1} / {images.length}</span>
            </div>
            <div className="gallery-thumbs">{images.map((image, index) => <button key={image} type="button" className={index === activeImage ? 'gallery-thumb active' : 'gallery-thumb'} onClick={() => setActiveImage(index)} aria-label={`Show gallery image ${index + 1}`}><img src={image} alt="" /></button>)}</div>
          </div>
        ) : (
          <div className="detail-banner-placeholder">
            <span className="center-placeholder-mark"><Building2 size={32} /></span>
            <div>
              <b>{center.name}</b>
              <p>{center.serviceTypes.join(' · ') || 'Childcare centre'} · {center.city}</p>
            </div>
          </div>
        )}

        <div className="detail-layout">
          <div className="detail-main">
            <section className="detail-section detail-overview">
              <div>
                <p className="eyebrow"><span /> A little about the place</p>
                <h2>Care that makes room to <em>grow.</em></h2>
                <p>{center.description || 'Approved childcare centre listed on Little Steps. Request a booking or check operating hours below.'}</p>
              </div>
              <span className="sample-badge"><BadgeCheck size={15} /> Approved listing</span>
            </section>

            <section className="detail-section">
              <h2>At a glance</h2>
              <div className="glance-grid">
                <div><Clock3 /><span><b>Operating hours</b><small>{center.hours}</small></span></div>
                <div><UsersRound /><span><b>Age groups</b><small>{center.ages.join(' · ') || 'All ages'}</small></span></div>
                <div><Heart /><span><b>Group capacity</b><small>{center.capacity}</small></span></div>
                <div><MapPin /><span><b>Location</b><small>{center.city}{center.pinCode ? ` (${center.pinCode})` : ''}</small></span></div>
              </div>
            </section>

            {center.serviceTypes?.length > 0 && (
              <section className="detail-section">
                <h2>Services offered</h2>
                <ul className="amenity-list">
                  {center.serviceTypes.map((service) => <li key={service}><Check size={15} />{service}</li>)}
                </ul>
              </section>
            )}

            {center.availability?.length > 0 && (
              <section className="detail-section">
                <h2>Weekly schedule</h2>
                <div className="schedule-grid">
                  {center.availability.map((day) => (
                    <div key={day.dayOfWeek} className={day.active ? 'schedule-row active' : 'schedule-row'}>
                      <b>{weekDays[day.dayOfWeek]}</b>
                      <span>{day.active ? `${day.startTime} – ${day.endTime}` : 'Closed'}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="detail-section">
              <h2>Safety &amp; verification</h2>
              <div className="safety-demo">
                <ShieldCheck size={20} />
                <div>
                  <b>{center.verification}</b>
                  <p>This provider and centre have been reviewed and approved by Little Steps admin. Always visit and confirm your child’s specific needs directly.</p>
                </div>
              </div>
              <div className="safety-demo" style={{ marginTop: 12 }}>
                <Camera size={20} />
                <div>
                  <b>
                    {center.cctv?.verified
                      ? (center.cctv.cctvInstalled
                        ? `Verified CCTV Installed (${center.cctv.cameraCount} cameras · ${center.cctv.coverageAreas.join(', ')})`
                        : 'Verified CCTV Declaration: Not installed')
                      : 'CCTV verification pending'}
                  </b>
                  <p>
                    {center.cctv?.verified
                      ? `Availability: ${center.cctv.availabilityStatus} · Working status: ${String(center.cctv.workingStatus || '').replace('_', ' ')}${center.cctv.lastInspectionDate ? ` · Last inspected ${center.cctv.lastInspectionDate}` : ''}. `
                      : 'Only admin-verified CCTV safety details are published. '}
                    <b>Coming Soon – Live CCTV Monitoring.</b>
                  </p>
                </div>
              </div>
            </section>

            <section className="detail-section">
              <h2>Parent reviews {center.rating ? `· ${center.rating}/5` : ''}</h2>
              {center.reviewsList.length ? <div className="space-y-3">{center.reviewsList.map((review) => <article key={review.id} className="rounded-xl border border-slate-200 p-4"><b className="flex items-center gap-1"><Star size={14} fill="currentColor" /> {review.rating}/5 · {review.parentName}</b><p className="mt-2 text-sm text-slate-600">{review.comment}</p><small className="text-slate-400">{new Date(review.createdAt).toLocaleDateString('en-IN')}</small></article>)}</div> : <p className="detail-muted">No approved reviews yet.</p>}
            </section>

            <section className="detail-section">
              <h2>Location</h2>
              <div className="map-placeholder">
                <span className="map-pin"><MapPin size={22} /></span>
                <div><b>{center.city}</b><small>{center.pinCode ? `PIN ${center.pinCode}` : 'Verified address'}</small></div>
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${center.address}, ${center.city}`)}`} target="_blank" rel="noreferrer">Open map <span aria-hidden="true">↗</span></a>
              </div>
              <p className="detail-muted">{center.address}</p>
            </section>
          </div>

          <aside className="price-card">
            <p className="eyebrow"><span /> Transparent pricing</p>
            <h2>Choose your rhythm.</h2>
            <p className="detail-muted">Published centre rates for hourly, full-day, and monthly bookings.</p>
            <div className="price-plans">
              {center.plans.map((plan) => (
                <div key={plan.name}>
                  <span>{plan.name}</span>
                  <b>₹{plan.price}<small>{plan.name === 'Hourly care' ? '/ hour' : plan.name === 'Full day' ? '/ day' : '/ month'}</small></b>
                </div>
              ))}
            </div>
            <button className="button button-full" type="button" onClick={handleBookClick}>
              {user?.role === 'parent' ? 'Request a booking' : 'Sign in to book'} <CalendarDays size={16} />
            </button>
            <p className="booking-note"><ShieldCheck size={14} /> Booking requests reserve capacity server-side once confirmed.</p>
            <div className="price-card-hours"><Clock3 size={16} /><span><b>Hours</b><small>{center.hours}</small></span></div>
          </aside>
        </div>
      </div>
    </div>
  )
}
