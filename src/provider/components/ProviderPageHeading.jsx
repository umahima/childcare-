export default function ProviderPageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="provider-page-heading">
      <div>
        {eyebrow && <p className="provider-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="provider-page-description">{description}</p>}
      </div>
      {action && <div className="provider-heading-action">{action}</div>}
    </div>
  )
}
