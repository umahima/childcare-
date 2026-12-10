export default function SectionHeading({ eyebrow, title, description, align = 'left', dark = false }) {
  return (
    <div className={`section-heading align-${align}${dark ? ' section-heading-dark' : ''}`}>
      {eyebrow && <p className="eyebrow"><span />{eyebrow}</p>}
      <h2>{title}</h2>
      {description && <p className="section-description">{description}</p>}
    </div>
  )
}
