import { CalendarDays, MapPin, Search, UsersRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function SearchBar({ initialLocation = '' }) {
  const navigate = useNavigate()
  const [location, setLocation] = useState(initialLocation)
  const [age, setAge] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  function submitSearch(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (location.trim()) params.set('location', location.trim())
    if (age) params.set('age', age)
    if (time) params.set('time', time)
    if (date) params.set('date', date)
    navigate(`/find-daycare?${params.toString()}`)
  }

  return (
    <form className="search-panel" onSubmit={submitSearch}>
      <label className="search-field">
        <span className="field-icon"><MapPin size={18} /></span>
        <span className="field-copy"><span>Where</span><input aria-label="Location" placeholder="City or neighbourhood" value={location} onChange={(event) => setLocation(event.target.value)} /></span>
      </label>
      <label className="search-field">
        <span className="field-icon field-lavender"><UsersRound size={18} /></span>
        <span className="field-copy"><span>Age group</span><select aria-label="Age group" value={age} onChange={(event) => setAge(event.target.value)}><option value="">Select an age</option><option value="under2">Under 2 years</option><option value="2to4">2–4 years</option><option value="4to8">4–8 years</option></select></span>
      </label>
      <label className="search-field search-date">
        <span className="field-icon field-mint"><CalendarDays size={18} /></span>
        <span className="field-copy"><span>When</span><input aria-label="Date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></span>
      </label>
      <label className="search-field search-time">
        <span className="field-copy"><span>Care timing</span><select aria-label="Care timing" value={time} onChange={(event) => setTime(event.target.value)}><option value="">Any timing</option><option value="day">Standard centre hours</option><option value="anytime">24×7 care</option></select></span>
      </label>
      <button className="button search-submit" type="submit"><Search size={18} /><span>Find care</span></button>
    </form>
  )
}
