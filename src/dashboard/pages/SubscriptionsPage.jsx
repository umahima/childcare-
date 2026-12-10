import { ArrowRight, CreditCard, Receipt } from 'lucide-react'
import { Link } from 'react-router-dom'
import DashPageHeading from '../components/DashPageHeading.jsx'

export default function SubscriptionsPage() {
  return (
    <div className="dash-page">
      <DashPageHeading
        eyebrow="Your ongoing care"
        title="Subscriptions & Recurring Care"
        description="Manage recurring monthly childcare plans and auto-renewal billing preferences."
      />
      <section className="dash-panel dash-subscription-panel">
        <div className="dash-panel-heading">
          <div>
            <p className="dash-eyebrow">Direct Billing Active</p>
            <h2>One-time & Monthly Invoicing</h2>
          </div>
          <span className="dash-review-heading-icon"><CreditCard size={17} /></span>
        </div>
        <div className="dash-inline-empty">
          <Receipt size={24} style={{ color: '#2563eb' }} />
          <p>
            Monthly care bookings are billed per reservation cycle with full GST tax receipts. Settle booking dues or manage care deposits anytime in Payments & Billing.
          </p>
          <Link to="/dashboard/payments" className="dash-button" style={{ marginTop: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            Go to Payments & Billing <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  )
}
