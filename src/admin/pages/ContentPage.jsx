import { useState } from 'react'
import { BookOpenText, Pencil, ShieldCheck } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import AdminStatusBadge from '../components/AdminStatusBadge.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'
import { formatAdminDate } from '../adminUtils.js'

export default function ContentPage() {
  const { data } = useAdminData()
  const [kind, setKind] = useState('policies')
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState({ title: '', body: '' })
  const [publication, setPublication] = useState(null)
  const action = useAdminAction()
  const items = data.content[kind]

  function openEdit(item) {
    action.clearFeedback()
    setEditing(item)
    setDraft({ title: item.title, body: item.body })
  }

  async function saveEdit(event) {
    event.preventDefault()
    const path = kind === 'policies' ? `/records/policies/${editing.id}` : `/content/${kind}/${editing.id}`
    const success = await action.run(path, { method: 'PATCH', body: draft }, 'Safety policy updated.')
    if (success) setEditing(null)
  }

  async function togglePublication() {
    if (!publication) return
    const { item, published } = publication
    const path = kind === 'policies' ? `/records/policies/${item.id}` : `/content/${kind}/${item.id}`
    const success = await action.run(path, { method: 'PATCH', body: { published } }, `Safety policy ${published ? 'published' : 'unpublished'}.`)
    if (success) setPublication(null)
  }

  return (
    <>
      <AdminPageHeading eyebrow="SAFETY & CONTENT" title="Policies and platform content" description="Manage live safety policies and editable demo website content." />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-page-tabs" role="tablist" aria-label="Content section">
        <button className={`admin-tab${kind === 'policies' ? ' is-active' : ''}`} role="tab" aria-selected={kind === 'policies'} type="button" onClick={() => setKind('policies')}><ShieldCheck size={13} /> Safety policies</button>
        <button className={`admin-tab${kind === 'pages' ? ' is-active' : ''}`} role="tab" aria-selected={kind === 'pages'} type="button" onClick={() => setKind('pages')}><BookOpenText size={13} /> Website content</button>
      </div>
      <div className="admin-content-grid">{items.map((item) => <article className="admin-card admin-content-card" key={item.id}><div className="admin-content-card-top"><AdminStatusBadge status={item.published ? 'published' : 'draft'} /><span>Updated {formatAdminDate(item.updatedAt)}</span></div><h2>{item.title}</h2><p>{item.body}</p><div className="admin-content-actions"><button className="admin-button admin-button-outline" type="button" onClick={() => openEdit(item)}><Pencil size={13} /> Edit content</button><button className="admin-button admin-button-outline" type="button" onClick={() => setPublication({ item, published: !item.published })}>{item.published ? 'Unpublish' : 'Publish'}</button></div></article>)}{!items.length && <div className="admin-empty-state admin-empty-wide"><b>No sample content</b>There are no records in this content section.</div>}</div>
      {editing && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !action.busy) setEditing(null) }}><section className="admin-dialog admin-edit-content-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-content-title"><button className="admin-dialog-close" type="button" aria-label="Close editor" onClick={() => setEditing(null)}>×</button><span className="admin-dialog-icon"><Pencil size={17} /></span><h2 id="edit-content-title">Edit sample content</h2><p>Changes will remain in the isolated demo dataset.</p><form onSubmit={saveEdit}><div className="admin-form-field"><label htmlFor="content-title">Title</label><input id="content-title" value={draft.title} maxLength={100} required onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} /></div><div className="admin-form-field"><label htmlFor="content-body">Content</label><textarea id="content-body" value={draft.body} maxLength={3000} required onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} /></div>{action.error && <p className="admin-dialog-error" role="alert">{action.error}</p>}<div className="admin-dialog-actions"><button className="admin-button admin-button-outline" type="button" disabled={action.busy} onClick={() => setEditing(null)}>Cancel</button><button className="admin-button" type="submit" disabled={action.busy}>{action.busy ? 'Saving…' : 'Save demo content'}</button></div></form></section></div>}
      <AdminConfirmDialog open={Boolean(publication)} title={`${publication?.published ? 'Publish' : 'Unpublish'} safety policy?`} description={`This changes the publication status for “${publication?.item.title || 'this policy'}”.`} confirmLabel={`Confirm ${publication?.published ? 'publish' : 'unpublish'}`} busy={action.busy} error={action.error} onCancel={() => setPublication(null)} onConfirm={togglePublication} />
    </>
  )
}
