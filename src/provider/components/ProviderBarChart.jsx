export default function ProviderBarChart({ title, subtitle, bars, color = 'green', label = 'Illustrative sample chart' }) {
  const max = Math.max(1, ...bars.map((bar) => Number(bar.value) || 0))
  return (
    <section className="provider-panel">
      <div className="provider-panel-heading"><div><p className="provider-eyebrow">{subtitle}</p><h2>{title}</h2></div><span className="provider-chart-legend"><i className={`provider-chart-dot provider-chart-${color}`} /> Demo data</span></div>
      <div className={`provider-bar-chart provider-chart-${color}`} style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }} role="img" aria-label={label}>
        {bars.map((bar, index) => <div className="provider-bar-column" key={`${bar.label}-${index}`}><div className="provider-bar-track"><span style={{ height: `${Math.max(4, (Number(bar.value) / max) * 100)}%` }} /></div><small>{bar.label}</small></div>)}
      </div>
      <p className="provider-chart-footnote">Illustrative figures only · not connected to a live provider account</p>
    </section>
  )
}
