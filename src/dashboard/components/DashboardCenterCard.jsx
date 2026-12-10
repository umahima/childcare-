import { ArrowUpRight, Camera, Clock3, MapPin, Moon, ShieldCheck, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function DashboardCenterCard({ center, onBook }) {
  const cctvVerified = Boolean(center.cctv?.verified)
  const cctvInstalled = cctvVerified && Boolean(center.cctv?.cctvInstalled)

  return (
    <article className="dash-center-card">
      <Link to={`/dashboard/centers/${center.id}`} className="dash-center-image" aria-label={`View ${center.name} details`}>
        {center.image ? <img src={center.image} alt={center.name} loading="lazy" /> : <div className="dash-center-image-placeholder" aria-hidden="true"><span>{center.name.slice(0, 1)}</span><small>Center photos not provided</small></div>}
        {center.open247 && <span><Clock3 size={12} /> 24×7</span>}
      </Link>
      <div className="dash-center-card-content">
        <div className="dash-center-name-row"><div><p>{center.area} · {center.city}</p><h3>{center.name}</h3></div>{center.price > 0 && <span className="dash-center-price">₹{center.price}<small>/hr</small></span>}</div>
        <p className="dash-center-address"><MapPin size={13} /> {center.address}</p>
        <div className="dash-center-tags">
          {center.serviceTypes.slice(0, 3).map((service) => <span key={service}>{service.toLowerCase().includes('night') ? <Moon size={12} /> : <Sun size={12} />}{service}</span>)}
          {cctvInstalled && (
            <span className="!bg-[#e6f3ec] !text-[#246642]">
              <Camera size={12} /> Verified CCTV ({center.cctv.cameraCount})
            </span>
          )}
          {cctvVerified && !cctvInstalled && (
            <span>
              <ShieldCheck size={12} /> CCTV: None declared
            </span>
          )}
        </div>
        <div className="dash-center-card-actions"><Link to={`/dashboard/centers/${center.id}`}>View details <ArrowUpRight size={14} /></Link><button type="button" onClick={() => onBook(center)}>Create booking</button></div>
      </div>
    </article>
  )
}
