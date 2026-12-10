import { useMemo, useState } from 'react'
import { BadgeCheck, Edit3, Plus, Search, UserRound, UserRoundMinus, UserRoundPlus, X } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderStatus from '../components/ProviderStatus.jsx'
import { useProvider } from '../useProvider.js'

const emptyForm = { id: '', name: '', role: '', qualification: '', experience: '', verification: 'pending', enabled: true }

export default function CaregiversPage() {
  const { caregivers, saveCaregiver, toggleCaregiver } = useProvider()
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [expandedId, setExpandedId] = useState('')
  const [error, setError] = useState('')
  const visibleCaregivers = useMemo(() => caregivers.filter((caregiver) => `${caregiver.name} ${caregiver.role} ${caregiver.qualification}`.toLowerCase().includes(search.toLowerCase())), [caregivers, search])

  function handleEdit(caregiver) {
    setForm({ ...caregiver, experience: String(caregiver.experience) })
    setShowForm(true)
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const experience = Number(data.get('experience'))
    if (!Number.isInteger(experience) || experience < 0 || experience > 50) {
      setError('Enter experience from 0 to 50 whole years.')
      return
    }
    saveCaregiver({
      ...form,
      name: String(data.get('name')).trim(),
      role: String(data.get('role')).trim(),
      qualification: String(data.get('qualification')).trim(),
      experience,
    })
    setShowForm(false)
    setForm(emptyForm)
    setError('')
  }

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="The people who make the magic" title="Caregiver management" description="Add and maintain team profiles and verification state." action={<button className="provider-button" type="button" onClick={() => { setForm(emptyForm); setShowForm(true) }}><Plus size={16} /> Add caregiver</button>} />
      <div className="provider-toolbar"><label className="provider-search"><Search size={16} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, role, or qualification" aria-label="Search caregivers" /></label><span>{caregivers.length} team members</span></div>
      {showForm && <section className="provider-panel provider-caregiver-form-panel">
        <div className="provider-panel-heading"><div><p className="provider-eyebrow">{form.id ? 'Update profile' : 'New team member'}</p><h2>{form.id ? 'Edit caregiver' : 'Add caregiver'}</h2></div><button className="provider-icon-action" type="button" aria-label="Close caregiver form" onClick={() => { setShowForm(false); setError('') }}><X size={17} /></button></div>
        <form className="provider-form" onSubmit={handleSubmit}>
          <div className="provider-form-grid">
            <label>Caregiver name<input name="name" required minLength="2" maxLength="70" defaultValue={form.name} /></label>
            <label>Role<input name="role" required minLength="2" maxLength="70" defaultValue={form.role} placeholder="e.g. Early Years Educator" /></label>
            <label className="provider-field-full">Qualifications<input name="qualification" required minLength="2" maxLength="120" defaultValue={form.qualification} placeholder="e.g. Diploma in Early Childhood Care" /></label>
            <label>Experience (years)<input name="experience" type="number" min="0" max="50" step="1" required defaultValue={form.experience} /></label>
          </div>
          {error && <p className="provider-form-error" role="alert">{error}</p>}
          <div className="provider-form-actions"><button className="provider-button" type="submit">Save caregiver</button><button className="provider-button provider-button-outline" type="button" onClick={() => { setShowForm(false); setForm(emptyForm) }}>Cancel</button></div>
        </form>
      </section>}
      <div className="provider-caregiver-grid">
        {visibleCaregivers.length ? visibleCaregivers.map((caregiver, index) => <article className={`provider-caregiver-card${caregiver.enabled ? '' : ' provider-caregiver-disabled'}`} key={caregiver.id}>
          <div className={`provider-caregiver-avatar provider-avatar-tone-${index % 3}`}><UserRound size={20} /></div>
          <div className="provider-caregiver-title"><div><h2>{caregiver.name}</h2><p>{caregiver.role}</p></div><span className={`provider-enabled-pill${caregiver.enabled ? '' : ' provider-pill-disabled'}`}><i />{caregiver.enabled ? 'Enabled' : 'Disabled'}</span></div>
          <div className="provider-caregiver-meta"><span><BadgeCheck size={14} />{caregiver.qualification}</span><span>{caregiver.experience} years’ experience</span></div>
          <div className="provider-caregiver-bottom"><ProviderStatus status={caregiver.verification} /><button className="provider-text-button" type="button" onClick={() => setExpandedId(expandedId === caregiver.id ? '' : caregiver.id)}>{expandedId === caregiver.id ? 'Hide details' : 'View details'}</button></div>
          {expandedId === caregiver.id && <div className="provider-caregiver-detail"><b>Staff profile</b><span>Role: {caregiver.role}</span><span>Qualification: {caregiver.qualification}</span><span>Verification: {caregiver.verification}</span></div>}
          <div className="provider-caregiver-actions"><button type="button" className="provider-button provider-button-small provider-button-outline" onClick={() => handleEdit(caregiver)}><Edit3 size={14} /> Edit</button><button type="button" className={`provider-button provider-button-small ${caregiver.enabled ? 'provider-button-muted' : 'provider-button-soft'}`} onClick={() => toggleCaregiver(caregiver.id)}>{caregiver.enabled ? <><UserRoundMinus size={14} /> Disable</> : <><UserRoundPlus size={14} /> Enable</>}</button></div>
        </article>) : <div className="provider-panel provider-empty-state"><UserRound size={22} /><b>No caregivers found</b><span>Try a different search or add a team member.</span></div>}
      </div>
      <div className="provider-inline-notice"><BadgeCheck size={16} /><span>Changes require admin verification before a caregiver is marked approved.</span></div>
    </div>
  )
}
