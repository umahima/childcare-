import { useState } from 'react'
import { MessageSquareText, Star } from 'lucide-react'
import DashPageHeading from '../components/DashPageHeading.jsx'
import { useDashboard } from '../DashboardContext.jsx'
import { apiErrorMessage } from '../../api/http.js'

export default function ReviewsPage() {
  const { bookings, reviews, addReview } = useDashboard()
  const [bookingId, setBookingId] = useState(''); const [rating, setRating] = useState('5'); const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const eligible = bookings.filter((item) => item.status === 'completed' && !reviews.some((review) => review.bookingId === item.id))
  async function submit(event) { event.preventDefault(); setError(''); setBusy(true); try { await addReview({ bookingId, rating: Number(rating), comment }); setBookingId(''); setComment('') } catch (requestError) { setError(apiErrorMessage(requestError, 'Could not submit your review.')) } finally { setBusy(false) } }
  return <div className="dash-page"><DashPageHeading eyebrow="Little reflections" title="Reviews & ratings" description="Share feedback after completed care. Reviews are published after moderation." />
    {eligible.length > 0 && <section className="dash-panel dash-review-form-panel"><div className="dash-panel-heading"><div><p className="dash-eyebrow">Share feedback</p><h2>Review a completed booking</h2></div><span className="dash-review-heading-icon"><Star size={17} /></span></div><form className="dash-form" onSubmit={submit}><label>Completed booking<select required value={bookingId} onChange={(event) => setBookingId(event.target.value)}><option value="">Choose a booking</option>{eligible.map((item) => <option key={item.id} value={item.id}>{item.centerName} · {item.date}</option>)}</select></label><label>Rating<select value={rating} onChange={(event) => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map((item) => <option key={item} value={item}>{item} stars</option>)}</select></label><label>Comment<textarea required value={comment} onChange={(event) => setComment(event.target.value)} minLength="2" maxLength="1000" /></label>{error && <p className="dash-form-error" role="alert">{error}</p>}<button className="dash-button" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button></form></section>}
    <section className="dash-panel dash-review-form-panel"><div className="dash-panel-heading"><div><p className="dash-eyebrow">Your feedback</p><h2>Submitted reviews</h2></div><MessageSquareText size={18} /></div>{reviews.length ? reviews.map((item) => <article key={item.id}><b>{item.centerName} · {item.rating}/5 · {item.status}</b><p>{item.comment || 'No written comment.'}</p></article>) : <div className="dash-review-empty"><span><MessageSquareText size={21} /></span><h3>No reviews submitted</h3><p>Completed bookings can be reviewed here.</p></div>}</section></div>
}
