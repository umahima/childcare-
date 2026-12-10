export default function DashPageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="dash-page-heading">
      <div>
        {eyebrow && <p className="dash-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="dash-page-description">{description}</p>}
      </div>
      {action && <div className="dash-heading-action">{action}</div>}
    </div>
  )
}
