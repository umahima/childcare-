import { BadgeCheck, Building2, Clock3, MapPin, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function CenterCard({ center, compact = false }) {
  const isVerified = center.verification === 'Provider and center approved'
  const serviceSummary = center.serviceTypes?.length
    ? center.serviceTypes.slice(0, 2).join(' · ')
    : `${center.reviews || 0} family reviews`

  return (
    <article className={`center-card${compact ? ' center-card-compact' : ''}`}>
      <Link to={`/centers/${center.id}`} className="center-image-link" aria-label={`View ${center.name}`}>
        {center.image ? (
          <img className="center-image" src={center.image} alt={`${center.name} childcare centre`} loading="lazy" />
        ) : (
          <div className="center-image-placeholder" aria-hidden="true">
            <span className="center-placeholder-mark"><Building2 size={28} /></span>
            <b>{center.name.slice(0, 1).toUpperCase()}</b>
            <small>{center.city}</small>
          </div>
        )}
        <span className="image-chip">
          <BadgeCheck size={14} /> {isVerified ? 'Verified centre' : 'Demo listing'}
        </span>
        {center.open247 && <span className="hours-chip">24×7 care</span>}
      </Link>
      <div className="center-content">
        <div className="center-title-row">
          <div>
            <p className="center-kicker">{center.ages?.length ? center.ages.join(' · ') : center.ratingLabel}</p>
            <h3><Link to={`/centers/${center.id}`}>{center.name}</Link></h3>
          </div>
          {center.rating ? (
            <span className="rating"><Star size={14} fill="currentColor" /> {center.rating}</span>
          ) : (
            <span className="rating rating-verified">{center.capacity}</span>
          )}
        </div>
        <p className="center-location"><MapPin size={15} /> {center.area}{center.city && center.area !== center.city ? `, ${center.city}` : ''}</p>
        {!compact && center.description && <p className="center-description">{center.description}</p>}
        <div className="center-meta">
          <span><Clock3 size={15} /> {center.hours}</span>
          <span className="center-price">₹{center.price}<small> / hour</small></span>
        </div>
        <div className="center-card-bottom">
          <span className="review-count">{serviceSummary}</span>
          <Link className="card-link" to={`/centers/${center.id}`}>View details <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </article>
  )
}
