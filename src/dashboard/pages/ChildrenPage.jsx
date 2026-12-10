import { useState } from 'react'
import { Baby, CalendarDays, ClipboardList, Pencil, Plus, Trash2, X } from 'lucide-react'
import DashPageHeading from '../components/DashPageHeading.jsx'
import { useDashboard } from '../DashboardContext.jsx'
import { formatDate, getAge, initials } from '../dashboardUtils.js'
import { apiErrorMessage } from '../../api/http.js'

const emptyForm = { name: '', dateOfBirth: '', notes: '' }

export default function ChildrenPage() {
  const { children, saveChild, deleteChild } = useDashboard()
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function startAdd() {
    setForm(emptyForm)
    setEditingId('')
    setFormOpen(true)
  }

  function startEdit(child) {
    setForm({ name: child.name, dateOfBirth: child.dateOfBirth, notes: child.notes || '' })
    setEditingId(child.id)
    setFormOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSaving(true)
    setError('')
    try {
      await saveChild({ ...form, id: editingId || undefined })
      setFormOpen(false)
      setForm(emptyForm)
      setEditingId('')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not save this child profile.'))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    setError('')
    try {
      await deleteChild(deleteTarget.id)
      setDeleteTarget(null)
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not remove this child profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dash-page">
      <DashPageHeading eyebrow="The little ones you love" title="My children" description="Manage child profiles for your childcare booking requests." action={<button className="dash-button" type="button" onClick={startAdd}><Plus size={16} /> Add a child</button>} />
      <div className="dash-child-note"><Baby size={17} /><p><b>A gentle privacy reminder</b><span>Child profiles are saved to your account. Personal notes are not included in booking requests.</span></p></div>
      {error && !formOpen && <p className="dash-form-error" role="alert">{error}</p>}
      {children.length ? <div className="dash-children-grid">{children.map((child, index) => (
        <article className={`dash-child-card child-tone-${index % 3}`} key={child.id}>
          <div className="dash-child-top"><span className="dash-child-avatar">{initials(child.name)}</span><button type="button" className="dash-icon-soft" aria-label={`Edit ${child.name}`} onClick={() => startEdit(child)}><Pencil size={15} /></button></div>
          <p className="dash-eyebrow">Child profile</p><h2>{child.name}</h2>
          <div className="dash-child-facts"><span><CalendarDays size={14} /> Born {formatDate(child.dateOfBirth)}</span><b>{getAge(child.dateOfBirth)}</b></div>
          <div className="dash-child-care-notes"><ClipboardList size={15} /><p><small>Care notes</small><span>{child.notes || 'No care notes added.'}</span></p></div>
          <div className="dash-child-actions"><button type="button" onClick={() => startEdit(child)}><Pencil size={14} /> Edit details</button><button type="button" className="delete-child" onClick={() => setDeleteTarget(child)}><Trash2 size={14} /> Remove</button></div>
        </article>
      ))}</div> : <div className="dash-empty-state"><span><Baby size={24} /></span><h2>No child profiles yet</h2><p>Add a child profile to create a booking request.</p><button className="dash-button" type="button" onClick={startAdd}><Plus size={15} /> Add a child</button></div>}

      {formOpen && <div className="dash-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false) }}><section className="dash-modal" role="dialog" aria-modal="true" aria-labelledby="child-form-title"><div className="dash-modal-heading"><div><p className="dash-eyebrow">{editingId ? 'Edit profile' : 'A new little profile'}</p><h2 id="child-form-title">{editingId ? 'Update child details' : 'Add a child'}</h2></div><button type="button" className="dash-icon-soft" aria-label="Close dialog" onClick={() => !saving && setFormOpen(false)}><X size={18} /></button></div><form className="dash-form-grid" onSubmit={handleSubmit}><label className="dash-form-full">Child’s full name<input autoFocus name="name" required minLength="2" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Mila Shah" /></label><label className="dash-form-full">Date of birth<input name="dateOfBirth" type="date" required max={new Date().toISOString().slice(0, 10)} value={form.dateOfBirth} onChange={(event) => setForm((current) => ({ ...current, dateOfBirth: event.target.value }))} /></label><label className="dash-form-full">Personal notes (not shared with providers)<textarea name="notes" rows="3" maxLength="300" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Routines or preferences for your reference" /></label><p className="dash-form-hint dash-form-full">Avoid adding sensitive medical information. These notes are not included in booking requests.</p>{error && <p className="dash-form-error dash-form-full" role="alert">{error}</p>}<div className="dash-form-actions dash-form-full"><button type="button" className="dash-button dash-button-outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button><button type="submit" className="dash-button" disabled={saving}><Plus size={15} /> {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add child'}</button></div></form></section></div>}

      {deleteTarget && <div className="dash-modal-backdrop" role="presentation"><section className="dash-modal dash-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-child-title"><span className="dash-confirm-icon"><Trash2 size={19} /></span><h2 id="delete-child-title">Remove {deleteTarget.name}?</h2><p>This removes the child profile from your account. Child profiles linked to bookings cannot be removed.</p>{error && <p className="dash-form-error" role="alert">{error}</p>}<div className="dash-form-actions"><button type="button" className="dash-button dash-button-outline" onClick={() => setDeleteTarget(null)} disabled={saving}>Keep profile</button><button type="button" className="dash-button dash-button-danger" onClick={confirmDelete} disabled={saving}>{saving ? 'Removing…' : 'Remove profile'}</button></div></section></div>}
    </div>
  )
}
