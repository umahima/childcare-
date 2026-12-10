import { Baby, Blocks, HeartHandshake, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'

const icons = { Sun, Blocks, Moon, HeartHandshake, Baby }

export default function ServiceCard({ service }) {
  const Icon = icons[service.icon]
  return (
    <article className={`service-card tone-${service.tone}`}>
      <div className="service-icon"><Icon size={22} strokeWidth={1.7} /></div>
      <h3>{service.title}</h3>
      <p>{service.description}</p>
      <Link to="/find-daycare" className="card-link">Explore care <span aria-hidden="true">↗</span></Link>
    </article>
  )
}
