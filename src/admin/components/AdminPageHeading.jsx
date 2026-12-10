export default function AdminPageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="admin-page-heading">
      <div>
        {eyebrow && <p className="admin-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="admin-page-description">{description}</p>}
      </div>
      {action && <div className="admin-heading-action">{action}</div>}
    </div>
  )
}
