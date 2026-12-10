import { Check, CircleHelp, CreditCard, Lock, Receipt, ShieldCheck, Smartphone, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import SectionHeading from '../components/SectionHeading.jsx'

const plans = [
  { title: 'Little visit', descriptor: 'Hourly care', price: '₹150–220', suffix: '/ hour', tone: 'peach', points: ['Flexible hourly bookings', 'Pay only for care hours used', 'Digital check-in & receipts'] },
  { title: 'Full day', descriptor: 'Daily care', price: '₹850–1,400', suffix: '/ day', tone: 'blue', popular: true, points: ['Full daycare coverage', 'Includes meals & activity reports', 'Instant slot confirmation'] },
  { title: 'Growing routine', descriptor: 'Monthly care', price: '₹11,000–18,000', suffix: '/ month', tone: 'mint', points: ['Consistent recurring care plan', 'Discounted long-term pricing', 'Dedicated caregiver allocation'] },
]

const paymentFeatures = [
  {
    icon: Smartphone,
    title: 'Instant UPI & QR Payments',
    description: 'Pay seamlessly using Google Pay, PhonePe, Paytm, BHIM, or any UPI app with zero transaction charges.',
  },
  {
    icon: CreditCard,
    title: 'All Cards & Net Banking',
    description: 'Supports Visa, Mastercard, RuPay credit and debit cards, along with Net Banking across 50+ Indian banks.',
  },
  {
    icon: ShieldCheck,
    title: 'Escrow-Protected Booking',
    description: 'Payments remain safeguarded until the provider confirms the care schedule. Instant automated refunds on cancellations.',
  },
  {
    icon: Receipt,
    title: 'Automated Tax Invoices',
    description: 'Receive itemized GST-compliant receipts and tax invoices instantly in your dashboard for easy reimbursement and tracking.',
  },
]

export default function Pricing() {
  return (
    <div className="page-content">
      <section className="page-intro pricing-intro">
        <p className="eyebrow"><span /> Clear from the start</p>
        <h1>A little clarity<br />goes a <em>long way.</em></h1>
        <p>Explore flexible childcare plans with transparent pricing and secure online payments.</p>
      </section>

      {/* Pricing Cards Grid */}
      <section className="section pricing-section">
        <div className="pricing-grid">
          {plans.map((plan) => (
            <article key={plan.title} className={`pricing-card pricing-${plan.tone}${plan.popular ? ' pricing-popular' : ''}`}>
              {plan.popular && <span className="popular-pill">A family favourite</span>}
              <p className="pricing-descriptor">{plan.descriptor}</p>
              <h2>{plan.title}</h2>
              <p className="pricing-price">{plan.price}<small>{plan.suffix}</small></p>
              <p className="pricing-caveat">Estimated provider rates</p>
              <ul>
                {plan.points.map((point) => (
                  <li key={point}><Check size={15} /> {point}</li>
                ))}
              </ul>
              <Link to="/find-daycare" className={plan.popular ? 'button button-full' : 'button button-full button-outline'}>
                Book a centre <span aria-hidden="true">↗</span>
              </Link>
            </article>
          ))}
        </div>
        <p className="pricing-footnote">
          <CircleHelp size={16} /> Rates are set by verified childcare centers based on child age, timings, and selected amenities.
        </p>
      </section>

      {/* Dedicated Payment System Section */}
      <section className="section" style={{ background: '#e9eef5', padding: '4rem 1.5rem', borderRadius: '24px', margin: '2rem auto', maxWidth: '1180px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto 3rem', textAlign: 'center' }}>
          <p className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#26466d' }}>
            <Lock size={15} /> Secure Payment System
          </p>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, margin: '0.5rem 0 1rem', color: '#1d2d42' }}>
            Fast, transparent, and <em>100% secure.</em>
          </h2>
          <p style={{ color: '#667487', fontSize: '1.05rem', lineHeight: 1.6, margin: 0 }}>
            Little Steps brings hassle-free billing to childcare. Settle booking reservations or make care advances with instant digital verification.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
          {paymentFeatures.map((feat) => {
            const Icon = feat.icon
            return (
              <div
                key={feat.title}
                style={{
                  background: '#ffffff',
                  padding: '1.75rem',
                  borderRadius: '16px',
                  boxShadow: '0 4px 12px rgba(29, 45, 66, 0.04)',
                  border: '1px solid #dde4ee',
                }}
              >
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#e9eef5', color: '#26466d', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                  <Icon size={22} />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 0.5rem', color: '#1d2d42' }}>{feat.title}</h3>
                <p style={{ color: '#667487', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>{feat.description}</p>
              </div>
            )
          })}
        </div>

        {/* Payment Methods Banner */}
        <div style={{ background: '#ffffff', border: '1px solid #dde4ee', borderRadius: '16px', padding: '1.5rem 2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <h4 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 700, color: '#1d2d42' }}>Accepted Payment Options</h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#667487' }}>UPI · Google Pay · PhonePe · Paytm · RuPay · Visa · Mastercard · Net Banking</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', background: '#fbeae2', color: '#9c4c2e', padding: '0.35rem 0.75rem', borderRadius: '99px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <ShieldCheck size={14} /> PCI-DSS Compliant
            </span>
            <Link to="/register" className="button button-small">
              Create Parent Account <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="pricing-faq">
        <div className="section faq-grid">
          <SectionHeading
            eyebrow="A few helpful notes"
            title={<>Questions about <em>pricing & payments?</em></>}
            description="Clear answers regarding pricing, reservations, and payment processing."
          />
          <div className="faq-list">
            <details>
              <summary>How does the payment system work?</summary>
              <p>Once you select an approved childcare centre and submit a booking request, you can pay directly using UPI, Card, or Net Banking from your parent dashboard. An instant digital receipt and GST tax invoice are automatically generated.</p>
            </details>
            <details>
              <summary>Can I book or pay through this platform?</summary>
              <p>Yes! Little Steps features an integrated booking and payments workflow. You can view center rates, reserve slots, and complete payments securely online.</p>
            </details>
            <details>
              <summary>What payment methods are supported?</summary>
              <p>We accept all standard Indian payment methods: UPI (Google Pay, PhonePe, Paytm, BHIM), RuPay, Visa, Mastercard, and Net Banking across all major domestic banks.</p>
            </details>
            <details>
              <summary>What is your cancellation and refund policy?</summary>
              <p>If a booking is cancelled before provider confirmation or according to the center's cancellation window, refunds are automatically credited back to your original payment method.</p>
            </details>
          </div>
        </div>
      </section>
    </div>
  )
}
