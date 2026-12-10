import { useEffect, useState } from 'react'
import { Building2, Save } from 'lucide-react'
import { apiErrorMessage } from '../../api/http.js'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import { useProvider } from '../useProvider.js'

const serviceOptions = ['Day Care', 'Crèche', 'Night Care', 'Emergency Care', 'Babysitting']
const ageOptions = ['Infant', 'Toddler', 'Preschool']

export default function CenterManagement() {
  const { center, provider, updateCenter } = useProvider()
  const [name, setName] = useState(center?.name || provider?.centerName || '')
  const [description, setDescription] = useState(center?.description || '')
  const [address, setAddress] = useState(center?.address || '')
  const [city, setCity] = useState(center?.city || '')
  const [pinCode, setPinCode] = useState(center?.pinCode || '')
  const [capacity, setCapacity] = useState(String(center?.capacity || 10))
  const [serviceTypes, setServiceTypes] = useState(center?.serviceTypes || ['Day Care'])
  const [ageGroups, setAgeGroups] = useState(center?.ageGroups || ['Toddler'])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!center) return
    setName(center.name || '')
    setDescription(center.description || '')
    setAddress(center.address || '')
    setCity(center.city || '')
    setPinCode(center.pinCode || '')
    setCapacity(String(center.capacity || 10))
    setServiceTypes(center.serviceTypes || ['Day Care'])
    setAgeGroups(center.ageGroups || ['Toddler'])
  }, [center])

  function toggleItem(list, value, setter) {
    setter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value])
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!serviceTypes.length || !ageGroups.length) {
      setError('Select at least one service type and one age group.')
      return
    }
    setSaving(true)
    try {
      await updateCenter({
        name,
        description,
        address,
        city,
        pinCode,
        capacity: Number(capacity),
        serviceTypes,
        ageGroups,
      })
      setMessage('Centre profile saved and submitted for admin review.')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not save centre details.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="provider-page">
      <ProviderPageHeading
        eyebrow="Your childcare space"
        title="Centre management"
        description="Create or update your childcare centre profile, capacity, services, and age groups."
      />
      <form className="provider-panel" onSubmit={handleSubmit}>
        <div className="provider-panel-heading">
          <div>
            <p className="provider-eyebrow">Centre details</p>
            <h2>{center ? 'Update your centre' : 'Register your centre'}</h2>
          </div>
          <span className="provider-panel-icon provider-tone-mint"><Building2 size={17} /></span>
        </div>

        <div className="provider-form-grid">
          <label>
            Centre name
            <input type="text" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Little Willow Crèche" />
          </label>
          <label>
            Capacity (children)
            <input type="number" required min={1} max={500} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </label>
          <label>
            Street address
            <input type="text" required maxLength={240} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Building, street, area" />
          </label>
          <label>
            City
            <input type="text" required maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pune" />
          </label>
          <label>
            PIN code
            <input type="text" required maxLength={12} value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="e.g. 411045" />
          </label>
          <label className="provider-form-full">
            Description
            <textarea rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Share your approach, facilities, and daily rhythm" />
          </label>
        </div>

        <div className="provider-form-group">
          <p className="provider-eyebrow">Services offered</p>
          <div className="provider-chip-group">
            {serviceOptions.map((service) => (
              <button
                key={service}
                type="button"
                className={serviceTypes.includes(service) ? 'provider-chip selected' : 'provider-chip'}
                onClick={() => toggleItem(serviceTypes, service, setServiceTypes)}
              >
                {service}
              </button>
            ))}
          </div>
        </div>

        <div className="provider-form-group">
          <p className="provider-eyebrow">Age groups</p>
          <div className="provider-chip-group">
            {ageOptions.map((age) => (
              <button
                key={age}
                type="button"
                className={ageGroups.includes(age) ? 'provider-chip selected' : 'provider-chip'}
                onClick={() => toggleItem(ageGroups, age, setAgeGroups)}
              >
                {age}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="provider-form-message" role="alert">{error}</p>}
        {message && <p className="provider-form-message" role="status">{message}</p>}

        <div className="provider-form-actions">
          <button className="provider-button" type="submit" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving…' : 'Save centre details'}
          </button>
        </div>
      </form>
    </div>
  )
}
