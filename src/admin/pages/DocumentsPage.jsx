import { useMemo, useState } from 'react'
import { ExternalLink, FileCheck2, Search, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

export default function DocumentsPage() {
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [detailError, setDetailError] = useState('')
  const rows = useMemo(() => data.documents.filter((item) => (
    `${item.name} ${item.kind} ${item.ownerName} ${item.ownerType}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'all' || item.status === filter)
  )), [data.documents, filter, query])

  function viewMetadata(document) {
    setDetailError('')
    setSelected(document)
  }

  const reviewPath = selected?.ownerType === 'Provider' ? '/admin/providers' : selected?.ownerType === 'Center' ? '/admin/centers' : '/admin/caregivers'

  return (
    <>
      <AdminPageHeading eyebrow="DOCUMENT MANAGEMENT" title="Document records" description="Inspect protected provider documents and continue verification through the associated provider review." />
      {detailError && <div className="admin-feedback admin-feedback-error" role="alert">{detailError}<button type="button" onClick={() => setDetailError('')}>Dismiss</button></div>}
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search file name, owner or type" aria-label="Search documents" /></label><select className="admin-control" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter document status"><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select><span className="admin-count-label">{rows.length} metadata records</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>DOCUMENT METADATA</th><th>OWNER</th><th>RECEIVED</th><th>STATUS</th><th>REVIEW</th><th>ACCESS</th></tr></thead><tbody>
          {rows.map((item) => <tr key={item.id}><td><span className="admin-table-primary">{item.name}</span><span className="admin-table-secondary">{item.kind}</span></td><td>{item.ownerName}<span className="admin-table-secondary">{item.ownerType}</span></td><td>{formatAdminDate(item.receivedAt)}</td><td><AdminStatusBadge status={item.status} /></td><td><Link className="admin-text-link" to={item.ownerType === 'Provider' ? '/admin/providers' : item.ownerType === 'Center' ? '/admin/centers' : '/admin/caregivers'}>Open review <ExternalLink size={12} /></Link></td><td><button className="admin-button admin-button-outline admin-button-compact" type="button" onClick={() => viewMetadata(item)}>View metadata</button></td></tr>)}
          {!rows.length && <tr><td className="admin-table-empty" colSpan="6"><FileCheck2 size={17} /> No matching document records.</td></tr>}
        </tbody></table></div>
      </div>
      {selected && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section className="admin-dialog admin-document-dialog" role="dialog" aria-modal="true" aria-labelledby="document-dialog-title"><button className="admin-dialog-close" type="button" aria-label="Close document metadata" onClick={() => setSelected(null)}>×</button><span className="admin-dialog-icon"><FileCheck2 size={19} /></span><h2 id="document-dialog-title">{selected.kind}</h2><p>{selected.name}</p><div className="admin-document-meta"><span>Owner <b>{selected.ownerName} · {selected.ownerType}</b></span><span>Received <b>{formatAdminDate(selected.receivedAt)}</b></span><span>Status <b><AdminStatusBadge status={selected.status} /></b></span></div><div className="admin-document-warning"><ShieldAlert size={16} /><span>Protected document metadata. The file is served through the authorized admin endpoint only.</span></div><div className="admin-dialog-actions"><Link className="admin-button" to={reviewPath} onClick={() => setSelected(null)}>Continue to verification</Link><button className="admin-button admin-button-outline" type="button" onClick={() => setSelected(null)}>Close</button></div></section></div>}
    </>
  )
}
