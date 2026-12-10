import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BadgeIndianRupee,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import DashPageHeading from '../components/DashPageHeading.jsx'
import { useDashboard } from '../DashboardContext.jsx'
import { apiErrorMessage } from '../../api/http.js'

const popularBanks = [
  'HDFC Bank',
  'State Bank of India',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
]

export default function PaymentsPage() {
  const [params] = useSearchParams()
  const { profile, bookings, payments, paymentsSummary, makePayment, payBooking, fetchPayments } = useDashboard()

  const requestedBookingId = params.get('bookingId') || ''
  const [selectedBookingId, setSelectedBookingId] = useState(requestedBookingId)
  const [customAmount, setCustomAmount] = useState('2500')
  const [paymentType, setPaymentType] = useState(requestedBookingId ? 'booking' : 'booking') // 'booking' | 'advance'
  const [method, setMethod] = useState('upi') // 'upi' | 'card' | 'netbanking'

  // Form fields
  const [upiId, setUpiId] = useState('parent@okaxis')
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242')
  const [cardExpiry, setCardExpiry] = useState('12/28')
  const [cardCvv, setCardCvv] = useState('•••')
  const [cardHolder, setCardHolder] = useState(profile?.name || 'Authorized Parent')
  const [selectedBank, setSelectedBank] = useState('HDFC Bank')

  // States
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [successPayment, setSuccessPayment] = useState(null)
  const [activeInvoice, setActiveInvoice] = useState(null)

  useEffect(() => {
    fetchPayments().catch(() => {})
  }, [fetchPayments])

  useEffect(() => {
    if (requestedBookingId) {
      setSelectedBookingId(requestedBookingId)
      setPaymentType('booking')
    }
  }, [requestedBookingId])

  // Unpaid bookings that can be paid
  const unpaidBookings = useMemo(() => {
    return bookings.filter(
      (b) => b.paymentStatus !== 'paid' && ['pending', 'confirmed'].includes(b.status)
    )
  }, [bookings])

  // Selected booking object
  const currentBooking = useMemo(() => {
    return bookings.find((b) => b.id === selectedBookingId) || unpaidBookings[0] || null
  }, [bookings, selectedBookingId, unpaidBookings])

  // Sync selectedBookingId if not set
  useEffect(() => {
    if (!selectedBookingId && unpaidBookings.length > 0) {
      setSelectedBookingId(unpaidBookings[0].id)
    }
  }, [selectedBookingId, unpaidBookings])

  const payableAmount = useMemo(() => {
    if (paymentType === 'booking') {
      return currentBooking?.amount || 0
    }
    return Number(customAmount) || 0
  }, [paymentType, currentBooking, customAmount])

  // Calculate unpaid total
  const unpaidTotal = useMemo(() => {
    return unpaidBookings.reduce((sum, b) => sum + (b.amount || 0), 0)
  }, [unpaidBookings])

  async function handleProcessPayment(e) {
    e?.preventDefault()
    setError('')

    if (paymentType === 'booking' && !currentBooking) {
      setError('Please select an active booking to pay for.')
      return
    }
    if (payableAmount <= 0) {
      setError('Please enter a valid payment amount greater than ₹0.')
      return
    }

    setProcessing(true)

    try {
      let res
      if (paymentType === 'booking' && currentBooking) {
        res = await payBooking(currentBooking.id, method, {
          upiId: method === 'upi' ? upiId : undefined,
          last4: method === 'card' ? '4242' : undefined,
          cardBrand: method === 'card' ? 'Visa' : undefined,
          bankName: method === 'netbanking' ? selectedBank : undefined,
        })
        setSuccessPayment({
          amount: currentBooking.amount,
          transactionId: res.payment?.transactionId || `PAY-${Date.now().toString(36).toUpperCase()}`,
          invoiceNumber: res.payment?.invoiceNumber || `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`,
          date: new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' }),
          description: `Care booking at ${currentBooking.centerName} (${currentBooking.plan} care for ${currentBooking.childName})`,
          method: method.toUpperCase(),
        })
      } else {
        const payload = {
          amount: payableAmount,
          paymentMethod: method,
          description: `Childcare Care Advance / Wallet Deposit`,
          last4: method === 'card' ? '4242' : undefined,
          cardBrand: method === 'card' ? 'Visa' : undefined,
          upiId: method === 'upi' ? upiId : undefined,
          bankName: method === 'netbanking' ? selectedBank : undefined,
        }
        res = await makePayment(payload)
        setSuccessPayment({
          amount: payableAmount,
          transactionId: res.payment?.transactionId || `PAY-${Date.now().toString(36).toUpperCase()}`,
          invoiceNumber: res.payment?.invoiceNumber || `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`,
          date: new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' }),
          description: 'Childcare Care Advance / Wallet Deposit',
          method: method.toUpperCase(),
        })
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Payment could not be processed. Please try again.'))
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="dash-page">
      <DashPageHeading
        eyebrow="Billing & Finances"
        title="Payments & Invoices"
        description="Review your payment records, settle childcare bookings securely, and generate verified tax invoices."
      />

      {/* Metric Cards */}
      <div className="dash-overview-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
        <div className="dash-metric-card" style={{ padding: '1.25rem', background: '#ffffff', borderRadius: '14px', border: '1px solid #eef0f2', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eef8f2', color: '#1a8b54', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BadgeIndianRupee size={24} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#68737d', fontWeight: 500 }}>Total Paid</p>
            <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.5rem', fontWeight: 700, color: '#1e242b' }}>
              ₹{(paymentsSummary.totalPaid || 0).toLocaleString('en-IN')}
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#1a8b54' }}>✓ Verified settlements</span>
          </div>
        </div>

        <div className="dash-metric-card" style={{ padding: '1.25rem', background: '#ffffff', borderRadius: '14px', border: '1px solid #eef0f2', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fef5eb', color: '#d96c14', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertCircle size={24} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#68737d', fontWeight: 500 }}>Unpaid Dues</p>
            <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.5rem', fontWeight: 700, color: unpaidTotal > 0 ? '#d96c14' : '#1e242b' }}>
              ₹{unpaidTotal.toLocaleString('en-IN')}
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#68737d' }}>{unpaidBookings.length} booking{unpaidBookings.length === 1 ? '' : 's'} awaiting settlement</span>
          </div>
        </div>

        <div className="dash-metric-card" style={{ padding: '1.25rem', background: '#ffffff', borderRadius: '14px', border: '1px solid #eef0f2', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ebf4ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Receipt size={24} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#68737d', fontWeight: 500 }}>Invoices Generated</p>
            <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.5rem', fontWeight: 700, color: '#1e242b' }}>
              {payments.length}
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#2563eb' }}>Digital receipts ready</span>
          </div>
        </div>
      </div>

      {/* Main Payment Section Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: '1.5rem', alignItems: 'start', marginBottom: '2rem' }}>
        
        {/* Left: Make a Payment System */}
        <section className="dash-panel" style={{ padding: '1.75rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #eef0f2' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <p style={{ margin: 0, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#2b7fff', fontWeight: 600 }}>
                Instant & Encrypted
              </p>
              <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.3rem', fontWeight: 700 }}>
                Make a Payment
              </h2>
            </div>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#16a34a', background: '#f0fdf4', padding: '0.3rem 0.65rem', borderRadius: '999px', fontWeight: 600 }}>
              <ShieldCheck size={14} /> 256-bit SSL Protected
            </span>
          </div>

          {error && (
            <div className="dash-form-error" role="alert" style={{ marginBottom: '1rem' }}>
              <AlertCircle size={15} /> {error}
            </div>
          )}

          {/* Payment Target Toggle */}
          <div style={{ display: 'flex', gap: '0.5rem', background: '#f6f7f9', padding: '0.35rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
            <button
              type="button"
              onClick={() => { setPaymentType('booking'); setError(''); }}
              style={{
                flex: 1,
                padding: '0.6rem',
                border: 'none',
                borderRadius: '8px',
                background: paymentType === 'booking' ? '#ffffff' : 'transparent',
                color: paymentType === 'booking' ? '#1e242b' : '#68737d',
                fontWeight: paymentType === 'booking' ? 600 : 500,
                boxShadow: paymentType === 'booking' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
              }}
            >
              <Calendar size={15} /> Settle Booking {unpaidBookings.length > 0 && <span style={{ background: '#f97316', color: '#fff', fontSize: '0.68rem', padding: '0.1rem 0.4rem', borderRadius: '99px' }}>{unpaidBookings.length}</span>}
            </button>
            <button
              type="button"
              onClick={() => { setPaymentType('advance'); setError(''); }}
              style={{
                flex: 1,
                padding: '0.6rem',
                border: 'none',
                borderRadius: '8px',
                background: paymentType === 'advance' ? '#ffffff' : 'transparent',
                color: paymentType === 'advance' ? '#1e242b' : '#68737d',
                fontWeight: paymentType === 'advance' ? 600 : 500,
                boxShadow: paymentType === 'advance' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
              }}
            >
              <Sparkles size={15} /> Childcare Deposit / Advance
            </button>
          </div>

          <form onSubmit={handleProcessPayment}>
            {paymentType === 'booking' ? (
              <div style={{ marginBottom: '1.25rem' }}>
                <label className="dash-field-label">
                  Select booking to settle
                  {unpaidBookings.length > 0 ? (
                    <select
                      value={selectedBookingId}
                      onChange={(e) => setSelectedBookingId(e.target.value)}
                      required
                      style={{ marginTop: '0.35rem' }}
                    >
                      {unpaidBookings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.centerName} · {b.childName} · {b.plan} care ({b.date}) — ₹{b.amount?.toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div style={{ padding: '0.85rem', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', color: '#166534', fontSize: '0.85rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={16} /> All your current bookings are fully paid! You can also make a care advance or deposit.
                    </div>
                  )}
                </label>
              </div>
            ) : (
              <div style={{ marginBottom: '1.25rem' }}>
                <label className="dash-field-label">
                  Advance amount (₹)
                  <input
                    type="number"
                    min="100"
                    step="50"
                    required
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    style={{ marginTop: '0.35rem' }}
                  />
                  <small style={{ color: '#68737d' }}>Common amounts: ₹1,000, ₹2,500, ₹5,000 (Credited against upcoming care bills)</small>
                </label>
              </div>
            )}

            {/* Payment Method Selector */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ fontSize: '0.88rem', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>
                Choose Payment Method
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setMethod('upi')}
                  style={{
                    padding: '0.75rem 0.5rem',
                    border: method === 'upi' ? '2px solid #2b7fff' : '1px solid #e2e8f0',
                    background: method === 'upi' ? '#eff6ff' : '#ffffff',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Smartphone size={20} color={method === 'upi' ? '#2b7fff' : '#475569'} style={{ margin: '0 auto 0.35rem' }} />
                  <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: method === 'upi' ? '#1e40af' : '#1e242b' }}>
                    UPI / QR
                  </span>
                  <small style={{ fontSize: '0.68rem', color: '#64748b' }}>GPay, PhonePe, Paytm</small>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('card')}
                  style={{
                    padding: '0.75rem 0.5rem',
                    border: method === 'card' ? '2px solid #2b7fff' : '1px solid #e2e8f0',
                    background: method === 'card' ? '#eff6ff' : '#ffffff',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <CreditCard size={20} color={method === 'card' ? '#2b7fff' : '#475569'} style={{ margin: '0 auto 0.35rem' }} />
                  <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: method === 'card' ? '#1e40af' : '#1e242b' }}>
                    Cards
                  </span>
                  <small style={{ fontSize: '0.68rem', color: '#64748b' }}>Visa, MC, RuPay</small>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('netbanking')}
                  style={{
                    padding: '0.75rem 0.5rem',
                    border: method === 'netbanking' ? '2px solid #2b7fff' : '1px solid #e2e8f0',
                    background: method === 'netbanking' ? '#eff6ff' : '#ffffff',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Building2 size={20} color={method === 'netbanking' ? '#2b7fff' : '#475569'} style={{ margin: '0 auto 0.35rem' }} />
                  <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: method === 'netbanking' ? '#1e40af' : '#1e242b' }}>
                    Net Banking
                  </span>
                  <small style={{ fontSize: '0.68rem', color: '#64748b' }}>All Indian banks</small>
                </button>
              </div>
            </div>

            {/* Method Details Box */}
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
              {method === 'upi' && (
                <div>
                  <label className="dash-field-label" style={{ marginBottom: '0.5rem' }}>
                    UPI ID / VPA
                    <input
                      type="text"
                      placeholder="e.g. mobileNumber@okhdfcbank"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      required
                      style={{ marginTop: '0.35rem' }}
                    />
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                    {['@okhdfcbank', '@okaxis', '@ybl', '@paytm'].map((handle) => (
                      <button
                        key={handle}
                        type="button"
                        onClick={() => setUpiId((curr) => `${curr.split('@')[0] || 'parent'}${handle}`)}
                        style={{ fontSize: '0.75rem', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '0.2rem 0.5rem', cursor: 'pointer' }}
                      >
                        {handle}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {method === 'card' && (
                <div>
                  <div style={{ marginBottom: '0.75rem' }}>
                    <label className="dash-field-label">
                      Card Number
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        required
                        style={{ marginTop: '0.35rem' }}
                      />
                    </label>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <label className="dash-field-label">
                      Valid Through (MM/YY)
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        required
                        style={{ marginTop: '0.35rem' }}
                      />
                    </label>
                    <label className="dash-field-label">
                      CVV / CVC
                      <input
                        type="password"
                        maxLength="4"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="123"
                        required
                        style={{ marginTop: '0.35rem' }}
                      />
                    </label>
                  </div>
                  <label className="dash-field-label">
                    Name on Card
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      required
                      style={{ marginTop: '0.35rem' }}
                    />
                  </label>
                </div>
              )}

              {method === 'netbanking' && (
                <div>
                  <label className="dash-field-label">
                    Select Your Bank
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      required
                      style={{ marginTop: '0.35rem' }}
                    >
                      {popularBanks.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>

            {/* Action Button */}
            <button
              type="submit"
              disabled={processing || (paymentType === 'booking' && !currentBooking)}
              className="dash-button"
              style={{
                width: '100%',
                padding: '0.85rem',
                fontSize: '1rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              {processing ? (
                <>
                  <RotateCcw size={18} className="animate-spin" /> Verifying & Processing…
                </>
              ) : (
                <>
                  <Lock size={16} /> Pay ₹{payableAmount.toLocaleString('en-IN')} Securely
                </>
              )}
            </button>
            <p style={{ textAlign: 'center', fontSize: '0.75rem', color: '#68737d', margin: '0.75rem 0 0' }}>
              Instant digital receipt & GST tax invoice generated upon settlement.
            </p>
          </form>
        </section>

        {/* Right: Order Summary & Guarantee */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="dash-panel" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #eef0f2' }}>
            <p className="dash-eyebrow">Settlement summary</p>
            <h2 style={{ fontSize: '1.2rem', margin: '0.2rem 0 1rem' }}>Order Details</h2>

            {currentBooking && paymentType === 'booking' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Childcare Center</span>
                  <b style={{ color: '#1e242b', textAlign: 'right' }}>{currentBooking.centerName}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Child Profile</span>
                  <b>{currentBooking.childName}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Care Plan</span>
                  <b>{currentBooking.plan} ({currentBooking.service})</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Care Date</span>
                  <b>{currentBooking.date}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Platform Fee</span>
                  <b style={{ color: '#16a34a' }}>FREE (₹0)</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem', fontSize: '1.1rem' }}>
                  <span style={{ fontWeight: 600 }}>Total Payable</span>
                  <b style={{ color: '#2b7fff', fontWeight: 800 }}>₹{payableAmount.toLocaleString('en-IN')}</b>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Purpose</span>
                  <b>Childcare Care Advance</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed #e2e8f0' }}>
                  <span style={{ color: '#68737d' }}>Platform Fee</span>
                  <b style={{ color: '#16a34a' }}>FREE (₹0)</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem', fontSize: '1.1rem' }}>
                  <span style={{ fontWeight: 600 }}>Total Payable</span>
                  <b style={{ color: '#2b7fff', fontWeight: 800 }}>₹{payableAmount.toLocaleString('en-IN')}</b>
                </div>
              </div>
            )}
          </section>

          {/* Trust & Guarantee Banner */}
          <div style={{ background: '#f8fdf9', border: '1px solid #dcfce7', borderRadius: '14px', padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#15803d', fontWeight: 700, marginBottom: '0.35rem' }}>
              <ShieldCheck size={20} /> Little Steps Escrow Guarantee
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#166534', lineHeight: 1.5 }}>
              Funds remain safely reserved until provider confirms service delivery. Full instant refunds in case of cancellations or schedule conflicts.
            </p>
          </div>
        </aside>
      </div>

      {/* Success Modal / Banner */}
      {successPayment && (
        <div className="dash-modal-backdrop" role="presentation" onClick={() => setSuccessPayment(null)}>
          <div
            className="dash-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '480px', padding: '2rem', textAlign: 'center', borderRadius: '20px' }}
          >
            <div style={{ width: '64px', height: '64px', background: '#dcfce7', color: '#15803d', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <CheckCircle2 size={36} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.5rem' }}>Payment Successful!</h2>
            <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '0 0 1.25rem' }}>
              Thank you for settling your childcare care plan. Your transaction has been recorded.
            </p>

            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: '#64748b' }}>Amount Settled</span>
                <b style={{ color: '#15803d', fontSize: '1rem' }}>₹{successPayment.amount.toLocaleString('en-IN')}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: '#64748b' }}>Transaction ID</span>
                <code style={{ fontSize: '0.8rem' }}>{successPayment.transactionId}</code>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: '#64748b' }}>Invoice No</span>
                <b>{successPayment.invoiceNumber}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Payment Mode</span>
                <b>{successPayment.method}</b>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="dash-button"
                style={{ flex: 1 }}
                onClick={() => {
                  const invoiceObj = {
                    invoiceNumber: successPayment.invoiceNumber,
                    transactionId: successPayment.transactionId,
                    date: successPayment.date,
                    amount: successPayment.amount,
                    currency: 'INR',
                    status: 'completed',
                    paymentMethod: successPayment.method.toLowerCase(),
                    description: successPayment.description,
                    customer: {
                      name: profile?.name || 'Parent',
                      email: profile?.email || '',
                      phone: profile?.mobile || '',
                    },
                    provider: {
                      centerName: currentBooking?.centerName || 'Little Steps Childcare Network',
                      address: 'Verified Little Steps Facility Partner',
                      gstin: '27AAACL1234F1Z8',
                    },
                    items: [
                      {
                        description: successPayment.description,
                        rate: successPayment.amount,
                        qty: 1,
                        total: successPayment.amount,
                      }
                    ],
                    subtotal: successPayment.amount,
                    tax: 0,
                    total: successPayment.amount,
                  }
                  setActiveInvoice(invoiceObj)
                  setSuccessPayment(null)
                }}
              >
                <FileText size={16} /> View Tax Invoice
              </button>
              <button
                type="button"
                className="dash-button dash-button-outline"
                onClick={() => setSuccessPayment(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment History & Invoices Table */}
      <section className="dash-panel" style={{ padding: '1.75rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #eef0f2' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <p className="dash-eyebrow">Digital Records</p>
            <h2 style={{ fontSize: '1.3rem', margin: '0.2rem 0 0' }}>Payment & Invoice History</h2>
          </div>
          <span style={{ color: '#68737d', fontSize: '0.85rem' }}>
            {payments.length} transaction{payments.length === 1 ? '' : 's'}
          </span>
        </div>

        {payments.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f1f5f9', textAlign: 'left', color: '#64748b' }}>
                  <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Date & Ref</th>
                  <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Description</th>
                  <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Method</th>
                  <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                  <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600, textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Invoice</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const dateStr = p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Recent'
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        <b style={{ display: 'block', color: '#1e242b' }}>{dateStr}</b>
                        <code style={{ fontSize: '0.72rem', color: '#64748b' }}>{p.transactionId}</code>
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        <span style={{ fontWeight: 500 }}>{p.description}</span>
                        {p.booking && (
                          <small style={{ display: 'block', color: '#64748b' }}>
                            {p.booking.centerName} · {p.booking.service}
                          </small>
                        )}
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        <span style={{ textTransform: 'uppercase', fontSize: '0.75rem', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600, color: '#475569' }}>
                          {p.paymentMethod}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right', fontWeight: 700, color: '#1e242b' }}>
                        ₹{(p.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', textAlign: 'center' }}>
                        <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                          ✓ Completed
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          className="dash-text-action"
                          style={{ fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          onClick={() => {
                            setActiveInvoice({
                              invoiceNumber: p.invoiceNumber || `INV-${new Date().getFullYear()}-001`,
                              transactionId: p.transactionId,
                              date: dateStr,
                              amount: p.amount,
                              currency: p.currency || 'INR',
                              status: p.status,
                              paymentMethod: p.paymentMethod,
                              description: p.description,
                              customer: {
                                name: p.payerName || profile?.name || 'Parent',
                                email: p.payerEmail || profile?.email || '',
                                phone: profile?.mobile || '',
                              },
                              provider: {
                                centerName: p.booking?.centerName || 'Little Steps Childcare Network',
                                address: p.booking?.centerLocation || 'Verified Facility Partner',
                                gstin: '27AAACL1234F1Z8',
                              },
                              items: [
                                {
                                  description: p.description,
                                  rate: p.amount,
                                  qty: 1,
                                  total: p.amount,
                                }
                              ],
                              subtotal: p.amount,
                              tax: 0,
                              total: p.amount,
                            })
                          }}
                        >
                          <FileText size={14} /> Receipt
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dash-inline-empty" style={{ padding: '2.5rem 1rem', textAlign: 'center' }}>
            <Receipt size={32} style={{ color: '#94a3b8', margin: '0 auto 0.75rem' }} />
            <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>No payment records yet</h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.85rem' }}>
              Payments made for booking reservations and childcare advances will appear here with downloadable tax invoices.
            </p>
          </div>
        )}
      </section>

      {/* Interactive Invoice Modal */}
      {activeInvoice && (
        <div className="dash-modal-backdrop" role="presentation" onClick={() => setActiveInvoice(null)}>
          <div
            className="dash-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '640px', width: '92%', padding: '2.25rem', background: '#ffffff', borderRadius: '20px' }}
          >
            {/* Modal Header Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#e0f2fe', color: '#0369a1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={18} />
                </span>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Tax Invoice & Receipt</h3>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="dash-button dash-button-outline"
                  onClick={() => window.print()}
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Printer size={14} /> Print
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoice(null)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', padding: '0.35rem' }}
                  aria-label="Close invoice"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Printable Invoice Area */}
            <div id="printable-invoice">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e242b', margin: '0 0 0.2rem' }}>
                    little steps<span style={{ color: '#2b7fff' }}>.</span>
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>Childcare & Early Learning Network</p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>GSTIN: {activeInvoice.provider.gstin}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#15803d', background: '#dcfce7', padding: '0.2rem 0.6rem', borderRadius: '99px' }}>
                    PAID IN FULL
                  </span>
                  <h4 style={{ margin: '0.5rem 0 0.2rem', fontSize: '1rem' }}>{activeInvoice.invoiceNumber}</h4>
                  <small style={{ color: '#64748b', fontSize: '0.78rem' }}>Date: {activeInvoice.date}</small>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', fontSize: '0.82rem' }}>
                <div>
                  <b style={{ color: '#475569', display: 'block', marginBottom: '0.25rem' }}>Billed To:</b>
                  <p style={{ margin: 0, fontWeight: 600, color: '#1e242b' }}>{activeInvoice.customer.name}</p>
                  <p style={{ margin: '0.15rem 0 0', color: '#64748b' }}>{activeInvoice.customer.email}</p>
                  {activeInvoice.customer.phone && <p style={{ margin: '0.15rem 0 0', color: '#64748b' }}>{activeInvoice.customer.phone}</p>}
                </div>
                <div>
                  <b style={{ color: '#475569', display: 'block', marginBottom: '0.25rem' }}>Facility / Provider:</b>
                  <p style={{ margin: 0, fontWeight: 600, color: '#1e242b' }}>{activeInvoice.provider.centerName}</p>
                  <p style={{ margin: '0.15rem 0 0', color: '#64748b' }}>{activeInvoice.provider.address}</p>
                </div>
              </div>

              {/* Items Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem 0.4rem' }}>Description</th>
                    <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '0.6rem 0.4rem', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {activeInvoice.items.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem 0.4rem' }}>
                        <b>{item.description}</b>
                      </td>
                      <td style={{ padding: '0.75rem 0.4rem', textAlign: 'center' }}>{item.qty}</td>
                      <td style={{ padding: '0.75rem 0.4rem', textAlign: 'right', fontWeight: 600 }}>₹{item.total.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-end', fontSize: '0.88rem', borderTop: '2px solid #e2e8f0', paddingTop: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '220px' }}>
                  <span style={{ color: '#64748b' }}>Subtotal:</span>
                  <b>₹{activeInvoice.subtotal.toLocaleString('en-IN')}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '220px' }}>
                  <span style={{ color: '#64748b' }}>Taxes & Fees:</span>
                  <b style={{ color: '#15803d' }}>₹0.00</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '220px', fontSize: '1.05rem', borderTop: '1px solid #cbd5e1', paddingTop: '0.4rem' }}>
                  <span>Total Paid:</span>
                  <b style={{ color: '#2b7fff' }}>₹{activeInvoice.total.toLocaleString('en-IN')}</b>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.75rem', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                <span>Txn ID: {activeInvoice.transactionId}</span>
                <span>Payment Mode: {activeInvoice.paymentMethod?.toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
