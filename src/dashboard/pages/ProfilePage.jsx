import { useEffect, useState } from 'react'
import { AtSign, Check, MapPin, Pencil, Phone, UserRound } from 'lucide-react'
import { useDashboard } from '../DashboardContext.jsx'
import { initials } from '../dashboardUtils.js'
import DashPageHeading from '../components/DashPageHeading.jsx'
import { apiErrorMessage } from '../../api/http.js'

export default function ProfilePage() {
  const { profile, updateProfile } = useDashboard()
  const [form, setForm] = useState(profile)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => setForm(profile), [profile])

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSaving(true)
    setError('')
    try {
      await updateProfile(form)
      setEditing(false)
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not save your profile.'))
    } finally {
      setSaving(false)
    }
  }

  function cancelEdit() {
    setForm(profile)
    setEditing(false)
  }

  return (
    <div className="dash-page">
      <DashPageHeading eyebrow="Your account" title="My profile" description="Manage the contact details associated with your Little Steps account." action={!editing && <button className="dash-button dash-button-outline" type="button" onClick={() => setEditing(true)}><Pencil size={15} /> Edit profile</button>} />
      <div className="dash-profile-layout">
        <section className="dash-panel dash-profile-card">
          <div className="dash-profile-cover"><span>✿</span><span>little steps</span></div>
          <div className="dash-profile-summary"><span className="dash-profile-large-avatar">{initials(profile.name)}</span><div><h2>{profile.name}</h2><p>Parent account</p></div><span className="dash-profile-edit-status"><Check size={13} /> Account profile</span></div>
          <div className="dash-profile-section-heading"><div><h3>Personal details</h3><p>Profile information for your account</p></div></div>
          {editing ? (
            <form className="dash-form-grid" onSubmit={handleSubmit}>
              <label>Full name<input name="name" required minLength="2" value={form.name} onChange={handleChange} autoComplete="name" /></label>
              <label>Email address<input name="email" type="email" required value={form.email} onChange={handleChange} autoComplete="email" /></label>
              <label>Mobile number<input name="mobile" type="tel" required minLength="8" maxLength="16" pattern="\+?[0-9 ]{8,15}" value={form.mobile} onChange={handleChange} autoComplete="tel" /></label>
              <label className="dash-form-full">Home address<textarea name="address" required minLength="5" rows="3" value={form.address} onChange={handleChange} autoComplete="street-address" /></label>
              {error && <p className="dash-form-error dash-form-full" role="alert">{error}</p>}
              <div className="dash-form-actions dash-form-full"><button type="button" className="dash-button dash-button-outline" onClick={cancelEdit} disabled={saving}>Cancel</button><button type="submit" className="dash-button" disabled={saving}><Check size={15} /> {saving ? 'Saving…' : 'Save changes'}</button></div>
            </form>
          ) : (
            <div className="dash-profile-details">
              <div><span><UserRound size={16} /></span><small>Full name</small><b>{profile.name}</b></div>
              <div><span><AtSign size={16} /></span><small>Email address</small><b>{profile.email}</b></div>
              <div><span><Phone size={16} /></span><small>Mobile number</small><b>{profile.mobile}</b></div>
              <div className="profile-address"><span><MapPin size={16} /></span><small>Home address</small><b>{profile.address}</b></div>
            </div>
          )}
        </section>
        <aside className="dash-panel dash-privacy-card"><span className="dash-privacy-icon"><Check size={17} /></span><p className="dash-eyebrow">Account information</p><h2>Manage your contact details.</h2><p>Your profile is saved to your Little Steps account. Keep your email and phone current so booking updates can reach you when notifications are enabled.</p><div className="privacy-lock"><span>✿</span> Account profile</div></aside>
      </div>
    </div>
  )
}
