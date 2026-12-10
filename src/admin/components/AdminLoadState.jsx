import { AlertCircle, RefreshCw } from 'lucide-react'

export default function AdminLoadState({ loading, error, onRetry }) {
  if (loading) return <div className="admin-load-state"><span className="admin-spinner" /><b>Loading protected demo records…</b></div>
  if (!error) return null
  return <div className="admin-load-error" role="alert"><AlertCircle size={18} /><div><b>Admin data could not be loaded</b><p>{error}</p></div><button className="admin-button admin-button-outline" type="button" onClick={onRetry}><RefreshCw size={14} /> Retry</button></div>
}
