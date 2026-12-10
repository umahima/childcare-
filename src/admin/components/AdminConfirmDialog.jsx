import { AlertTriangle, X } from 'lucide-react'

export default function AdminConfirmDialog({ open, title, description, confirmLabel, danger = false, busy = false, error = '', onConfirm, onCancel, children }) {
  if (!open) return null
  return (
    <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <section className="admin-dialog" role="alertdialog" aria-modal="true" aria-labelledby="admin-dialog-title" aria-describedby="admin-dialog-description">
        <button className="admin-dialog-close" type="button" aria-label="Close dialog" disabled={busy} onClick={onCancel}><X size={17} /></button>
        <span className={`admin-dialog-icon${danger ? ' admin-dialog-icon-danger' : ''}`}><AlertTriangle size={19} /></span>
        <h2 id="admin-dialog-title">{title}</h2>
        <p id="admin-dialog-description">{description}</p>
        {children}
        {error && <p className="admin-dialog-error" role="alert">{error}</p>}
        <div className="admin-dialog-actions"><button className="admin-button admin-button-outline" type="button" disabled={busy} onClick={onCancel}>Cancel</button><button className={`admin-button${danger ? ' admin-button-danger' : ''}`} type="button" disabled={busy} onClick={onConfirm}>{busy ? 'Saving…' : confirmLabel || 'Confirm demo action'}</button></div>
      </section>
    </div>
  )
}
