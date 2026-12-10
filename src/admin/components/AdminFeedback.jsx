import { CheckCircle2, X } from 'lucide-react'

export default function AdminFeedback({ message, error, onDismiss }) {
  const text = error || message
  if (!text) return null
  return <div className={`admin-feedback${error ? ' admin-feedback-error' : ''}`} role={error ? 'alert' : 'status'}>{error ? <X size={15} /> : <CheckCircle2 size={15} />}<span>{text}</span><button type="button" aria-label="Dismiss message" onClick={onDismiss}><X size={14} /></button></div>
}
