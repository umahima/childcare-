import { useMemo } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { ArrowDownUp, Clock3, MapPin, RefreshCw, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import CenterCard from '../components/CenterCard.jsx'
import { useCenterFilters } from '../hooks/useCenterFilters.js'

export default function FindDaycare() {
  const [searchParams] = useSearchParams()
  const initial = useMemo(() => ({
    location: searchParams.get('location') || '',
    age: searchParams.get('age') || '',
    time: searchParams.get('time') || '',
    open247: searchParams.get('time') === 'anytime',
  }), [searchParams])
  const { filters, updateFilter, clearFilters, filteredCenters, loading, error, reload } = useCenterFilters(initial)
  const date = searchParams.get('date')
  const hasFilters = Boolean(filters.location || filters.age || filters.time || filters.maxPrice || filters.open247)

  return (
    <div className="page-content find-page">
      <section className="find-hero"><div className="find-hero-inner"><p className="eyebrow"><span /> Find your little one’s place</p><h1>A good fit is<br />out <em>there.</em></h1><p>Explore verified daycare and crèche centres. Compare hours, age groups, and transparent pricing.</p><div className="find-hero-art"><span>♡</span><i /><b>✳</b></div></div></section>
      <section className="section finder-layout">
        <aside className="filter-panel">
          <div className="filter-title"><span><SlidersHorizontal size={17} /> Filters</span><button type="button" onClick={clearFilters}>Clear all</button></div>
          <label className="filter-label">Location<input type="search" placeholder="City, area, or PIN" value={filters.location} onChange={(event) => updateFilter('location', event.target.value)} /></label>
          <label className="filter-label">Age group<select value={filters.age} onChange={(event) => updateFilter('age', event.target.value)}><option value="">All age groups</option><option value="under2">Infant · under 2</option><option value="2to4">Toddler · 2–4</option><option value="4to8">Preschool · 4–8</option></select></label>
          <label className="filter-label">Timing<select value={filters.time} onChange={(event) => updateFilter('time', event.target.value)}><option value="">Any timing</option><option value="day">Standard centre hours</option><option value="anytime">24×7 care</option></select></label>
          <label className="filter-label">Hourly budget<select value={filters.maxPrice} onChange={(event) => updateFilter('maxPrice', event.target.value)}><option value="">Any price</option><option value="150">Up to ₹150</option><option value="180">Up to ₹180</option><option value="220">Up to ₹220</option><option value="400">Up to ₹400</option></select></label>
          <label className="check-filter"><input type="checkbox" checked={filters.open247} onChange={(event) => updateFilter('open247', event.target.checked)} /><span>Open 24×7</span></label>
          <div className="filter-help"><Clock3 size={16} /><p>Only admin-approved providers and centres appear in search results.</p></div>
        </aside>
        <div className="results-column">
          <div className="results-heading">
            <div>
              <p className="eyebrow"><span /> Approved childcare directory</p>
              <h2>{loading ? 'Searching centres…' : `${filteredCenters.length} verified ${filteredCenters.length === 1 ? 'centre' : 'centres'} available`}</h2>
              {date && <p className="date-context">Preferred date: {new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { dateStyle: 'medium' })} · sign in as a parent to request a booking.</p>}
            </div>
            <label className="sort-select"><ArrowDownUp size={15} /><select aria-label="Sort centers" value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)}><option value="recommended">Recommended</option><option value="rating">Top rated</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
          </div>
          {hasFilters && <div className="active-filter"><span><MapPin size={14} /> Showing your matches</span><button type="button" onClick={clearFilters}>Clear filters <X size={14} /></button></div>}
          {error ? (
            <div className="empty-state">
              <span>!</span>
              <h2>Could not reach the backend</h2>
              <p>{error}</p>
              <button className="button button-outline" type="button" onClick={reload}><RefreshCw size={15} /> Try again</button>
            </div>
          ) : loading ? (
            <div className="results-grid">
              {[0, 1, 2].map((item) => (
                <div className="center-card center-card-skeleton" key={item} aria-hidden="true">
                  <div className="skeleton-media" />
                  <div className="skeleton-body"><span /><span /><span /></div>
                </div>
              ))}
            </div>
          ) : filteredCenters.length > 0 ? (
            <div className="results-grid">{filteredCenters.map((center) => <CenterCard key={center.id} center={center} />)}</div>
          ) : (
            <div className="empty-state">
              <span>⌕</span>
              <h2>No approved centres match just yet</h2>
              <p>{hasFilters ? 'Try a nearby area or loosen a filter to see more centres.' : 'Once providers register and are approved by an admin, their centres will appear here.'}</p>
              {hasFilters && <button className="button button-outline" type="button" onClick={clearFilters}><RotateCcw size={15} /> Reset filters</button>}
            </div>
          )}
        </div>
      </section>
      <section className="section provider-cta"><p>Looking after little ones?</p><h2>Bring your centre to the <em>conversation.</em></h2><Link to="/register?role=provider" className="button button-outline">Explore provider registration <span aria-hidden="true">↗</span></Link></section>
    </div>
  )
}
