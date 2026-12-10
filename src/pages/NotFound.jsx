import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function NotFound() {
  const location = useLocation()
  return (
    <section className="not-found"><span className="not-found-flower">✿</span><p className="eyebrow"><span /> A little detour</p><h1>This page took<br />a <em>wrong turn.</em></h1><p>We couldn’t find “{location.pathname}”. Let’s help you find your way back.</p><Link className="button" to="/"><ArrowLeft size={16} /> Back to the beginning</Link></section>
  )
}
