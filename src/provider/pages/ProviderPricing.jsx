import { useState } from 'react'
import { BadgeIndianRupee, CalendarDays, Clock3, Save, Sparkles } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import { useProvider } from '../useProvider.js'
import { formatProviderMoney } from '../providerUtils.js'

const pricePlans = [
  { key: 'hourly', label: 'Hourly care', description: 'Flexible short visits', icon: Clock3, tone: 'peach', unit: 'per hour' },
  { key: 'daily', label: 'Daily care', description: 'A full day of play and care', icon: CalendarDays, tone: 'blue', unit: 'per day' },
  { key: 'monthly', label: 'Monthly plan', description: 'A familiar routine for families', icon: BadgeIndianRupee, tone: 'mint', unit: 'per month' },
]

export default function ProviderPricing() {
  const { pricing, updatePricing } = useProvider()
  const [values, setValues] = useState({ hourly: String(pricing.hourly), daily: String(pricing.daily), monthly: String(pricing.monthly) })
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const next = Object.fromEntries(pricePlans.map(({ key }) => [key, Number(values[key])]))
    if (Object.values(next).some((value) => !Number.isFinite(value) || value <= 0 || value > 1000000)) {
      setMessage('Enter a price greater than zero and no more than ₹10,00,000.')
      return
    }
    await updatePricing(next)
    setMessage('Published prices saved and submitted for centre review.')
  }

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="Clear prices, calmer planning" title="Pricing management" description="Set hourly, daily, and monthly rates for your centre." />
      <form className="provider-panel provider-pricing-panel" onSubmit={handleSubmit}>
        <div className="provider-panel-heading"><div><p className="provider-eyebrow">Your published plans</p><h2>Update your rates</h2></div><span className="provider-panel-icon provider-tone-peach"><Sparkles size={17} /></span></div>
        <div className="provider-pricing-grid">{pricePlans.map(({ key, label, description, icon: Icon, tone, unit }) => <article className="provider-price-card" key={key}><span className={`provider-price-icon provider-tone-${tone}`}><Icon size={18} /></span><h3>{label}</h3><p>{description}</p><label htmlFor={`price-${key}`}>Price in INR</label><div className="provider-price-input"><span>₹</span><input id={`price-${key}`} type="number" min="1" max="1000000" step="1" required value={values[key]} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} /><small>{unit}</small></div></article>)}</div>
        {message && <p className="provider-form-message" role="status">{message}</p>}
        <div className="provider-form-actions"><button className="provider-button" type="submit"><Save size={15} /> Publish prices</button></div>
        <p className="provider-form-footnote">Changes are saved to your centre profile and require review after an update. Current hourly rate: {formatProviderMoney(pricing.hourly)}.</p>
      </form>
      <div className="provider-inline-notice"><BadgeIndianRupee size={16} /><span>Published rates are used to calculate booking requests. Final payment processing remains separate.</span></div>
    </div>
  )
}
