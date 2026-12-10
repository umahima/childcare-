import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BadgeCheck, Camera, Clock3, MapPin, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import { useDashboard } from '../DashboardContext.jsx'
import DashPageHeading from '../components/DashPageHeading.jsx'
import DashboardCenterCard from '../components/DashboardCenterCard.jsx'

const ageFilters = [
  { value: 'under2', label: 'Infant · under 2' },
  { value: '2to4', label: 'Toddler · 2–4' },
  { value: '4to8', label: 'Preschool · 4–8' },
]
const serviceFilters = ['Day Care', 'Crèche', 'Night Care', 'Emergency Care', 'Babysitting']

export default function SearchCentersPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { centers, searchCenters, centersLoading, centersError } = useDashboard()
  const [city, setCity] = useState(searchParams.get('city') || '')
  const [pinCode, setPinCode] = useState(searchParams.get('pin') || '')
  const [location, setLocation] = useState(searchParams.get('location') || '')
  const [open247, setOpen247] = useState(false)
  const [verifiedCctvOnly, setVerifiedCctvOnly] = useState(false)
  const [ages, setAges] = useState([])
  const [services, setServices] = useState([])
  const [maxPrice, setMaxPrice] = useState(250)
  const [sort, setSort] = useState('recommended')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      searchCenters({
        city,
        location,
        pinCode,
        open247,
        maxPrice: maxPrice < 250 ? maxPrice : undefined,
        ageGroup: ages.length === 1 ? ages[0] : undefined,
        service: services.length === 1 ? services[0] : undefined,
      }).catch(() => {})
    }, 250)
    return () => window.clearTimeout(timer)
  }, [city, location, pinCode, open247, maxPrice, ages, services, searchCenters])

  const filteredCenters = useMemo(() => {
    const queryLocation = location.trim().toLowerCase()
    const matches = centers.filter((center) => {
      const locationText = `${center.city} ${center.area} ${center.address}`.toLowerCase()
      return (!queryLocation || locationText.includes(queryLocation))
        && (!open247 || center.open247)
        && (!verifiedCctvOnly || (center.cctv?.verified && center.cctv?.cctvInstalled))
        && (!ages.length || ages.some((age) => center.ageGroups.includes(age)))
        && (!services.length || services.some((service) => center.serviceTypes.includes(service)))
        && (maxPrice >= 250 || center.price <= maxPrice)
    })
    if (sort === 'price-low') matches.sort((a, b) => a.price - b.price)
    if (sort === 'price-high') matches.sort((a, b) => b.price - a.price)
    if (sort === 'rating') matches.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    return matches
  }, [centers, location, open247, verifiedCctvOnly, ages, services, maxPrice, sort])

  function toggleValue(list, value, setter) {
    setter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value])
  }

  function clearFilters() {
    setCity('')
    setPinCode('')
    setLocation('')
    setOpen247(false)
    setVerifiedCctvOnly(false)
    setAges([])
    setServices([])
    setMaxPrice(250)
    setSort('recommended')
  }

  const activeFilters = Boolean(city || pinCode || location || open247 || verifiedCctvOnly || ages.length || services.length || maxPrice < 250)

  return (
    <div className="dash-page">
      <DashPageHeading eyebrow="Find a little place to begin" title="Search centres" description="Search approved childcare centers using your city, PIN code, and care preferences." />
      <form className="dash-center-search" onSubmit={(event) => event.preventDefault()}>
        <label><span>City</span><input aria-label="City" value={city} onChange={(event) => setCity(event.target.value)} placeholder="e.g. Pune" /></label>
        <label><span>PIN code</span><input aria-label="PIN code" inputMode="numeric" pattern="[0-9]{0,6}" maxLength="6" value={pinCode} onChange={(event) => setPinCode(event.target.value.replace(/\D/g, ''))} placeholder="e.g. 411045" /></label>
        <label className="dash-search-location"><span>Area or location</span><input aria-label="Area or location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="e.g. Baner" /></label>
        <button className="dash-button" type="submit"><Search size={16} /> Search</button>
      </form>

      <div className="dash-search-layout">
        <aside className="dash-filter-panel">
          <div className="dash-filter-heading"><h2><SlidersHorizontal size={16} /> Filters</h2><button type="button" onClick={clearFilters}>Reset</button></div>
          <label className="dash-toggle-row"><span><Clock3 size={15} /> 24×7 availability</span><input type="checkbox" checked={open247} onChange={(event) => setOpen247(event.target.checked)} /><i /></label>
          <label className="dash-toggle-row"><span><Camera size={15} /> Verified CCTV installed</span><input type="checkbox" checked={verifiedCctvOnly} onChange={(event) => setVerifiedCctvOnly(event.target.checked)} /><i /></label>
          <fieldset className="dash-filter-group"><legend>Child age</legend>{ageFilters.map((filter) => <label key={filter.value}><input type="checkbox" checked={ages.includes(filter.value)} onChange={() => toggleValue(ages, filter.value, setAges)} /><span>{filter.label}</span></label>)}</fieldset>
          <fieldset className="dash-filter-group"><legend>Care type</legend>{serviceFilters.map((service) => <label key={service}><input type="checkbox" checked={services.includes(service)} onChange={() => toggleValue(services, service, setServices)} /><span>{service}</span></label>)}</fieldset>
          <div className="dash-filter-group dash-price-filter"><label htmlFor="max-price">Hourly price range <b>{maxPrice >= 250 ? '₹250+' : `₹${maxPrice}`}</b></label><input id="max-price" type="range" min="100" max="250" step="10" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} /><div><span>₹100</span><span>₹250+</span></div></div>
          <div className="dash-filter-help"><BadgeCheck size={15} /><p>Only centers with approved provider and center status are listed. Confirm details directly before booking.</p></div>
        </aside>
        <section className="dash-search-results" aria-live="polite">
          <div className="dash-results-top"><div><p className="dash-eyebrow">Approved center directory</p><h2>{filteredCenters.length} {filteredCenters.length === 1 ? 'centre' : 'centres'} to explore</h2></div><label className="dash-sort-select"><span>Sort by</span><select aria-label="Sort centers" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommended</option><option value="rating" disabled>Top rated (reviews unavailable)</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
          {centersError && <p className="dash-form-error" role="alert">{centersError}</p>}
          {centersLoading && <p className="dash-form-hint" role="status">Searching approved centers…</p>}
          <div className="dash-sample-warning"><span>i</span><p>Center details and prices are provider-submitted. Availability and capacity are checked when a booking request is submitted.</p></div>
          {activeFilters && <div className="dash-active-filters"><span><MapPin size={14} /> Filters applied</span><button type="button" onClick={clearFilters}>Clear filters <X size={13} /></button></div>}
          {filteredCenters.length ? <div className="dash-center-grid">{filteredCenters.map((center) => <DashboardCenterCard key={center.id} center={center} onBook={(selectedCenter) => navigate(`/dashboard/bookings/new?center=${selectedCenter.id}`)} />)}</div>
            : !centersLoading && !centersError && <div className="dash-empty-state"><span><Search size={22} /></span><h2>No approved centres match</h2><p>Try a nearby city, a different PIN code, or a wider price range.</p><button className="dash-button dash-button-outline" type="button" onClick={clearFilters}><RotateCcw size={14} /> Reset filters</button></div>}
        </section>
      </div>
    </div>
  )
}
