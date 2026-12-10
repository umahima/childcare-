import { Link } from 'react-router-dom'

export default function ProviderMetricCard({ label, value, note, icon: Icon, tone = 'mint', to }) {
  const content = (
    <>
      <div className="provider-metric-top"><span>{label}</span><span className={`provider-metric-icon provider-tone-${tone}`}><Icon size={18} /></span></div>
      <strong>{value}</strong>
      <p>{note}</p>
    </>
  )
  return to
    ? <Link className="provider-metric-card" to={to}>{content}</Link>
    : <article className="provider-metric-card">{content}</article>
}
