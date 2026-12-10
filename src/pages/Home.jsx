import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, BadgeCheck, Heart, ShieldCheck, Sparkles, Star, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api/http.js'
import { mapCenter } from '../api/centerMappers.js'
import CenterCard from '../components/CenterCard.jsx'
import Reveal from '../components/Reveal.jsx'
import SearchBar from '../components/SearchBar.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import ServiceCard from '../components/ServiceCard.jsx'
import RolePortalGrid from '../components/RolePortalGrid.jsx'
import { services } from '../data/centers.js'

const testimonials = [
  { quote: 'Finding a place that feels like an extension of our family made all the difference.', name: 'Aditi & Aarav', place: 'Pune · little steps family', initials: 'AA' },
  { quote: 'The filters made it so much easier to find flexible care close to home.', name: 'Rhea M.', place: 'Bengaluru · little steps family', initials: 'RM' },
  { quote: 'I could finally compare the details that matter to us, all in one place.', name: 'Kabir & Mira', place: 'Mumbai · little steps family', initials: 'KM' },
]

export default function Home() {
  const [featuredCenters, setFeaturedCenters] = useState([])
  const [centersLoading, setCentersLoading] = useState(true)

  useEffect(() => {
    let active = true
    api.get('/centers')
      .then(({ data }) => {
        if (active) setFeaturedCenters((data.centers || []).slice(0, 3).map(mapCenter))
      })
      .catch(() => {
        if (active) setFeaturedCenters([])
      })
      .finally(() => {
        if (active) setCentersLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <>
      <section className="hero-section">
        <div className="hero-backdrop hero-blob-one" /><div className="hero-backdrop hero-blob-two" />
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow hero-stagger-1"><span /> A little more peace of mind</p>
            <h1 className="hero-stagger-2">Trusted childcare,<br /><em>anytime, anywhere.</em></h1>
            <p className="hero-lede hero-stagger-3">For the big days, the long days, and all the in-between. Find care that feels right for your family.</p>
            <div className="hero-proof hero-stagger-4"><span className="proof-avatars"><i>A</i><i>M</i><i>S</i></span><span>Loved by families, made for little ones</span><span className="proof-stars"><Star size={14} fill="currentColor" /> 4.9</span></div>
          </div>
          <div className="hero-visual hero-visual-enter">
            <div className="hero-photo-wrap"><img src="/images/hero-feature.jpg" alt="Teacher and children building with wooden blocks in a sunlit room" /><span className="photo-sticker">Little days,<br />big wonder <Heart size={16} fill="currentColor" /></span></div>
            <div className="hero-note"><span className="note-icon"><ShieldCheck size={18} /></span><span><b>Care that starts with trust</b><small>Verified centre profiles &amp; bookings</small></span></div>
            <div className="hero-sparkle"><Sparkles size={25} /></div>
          </div>
          <div className="hero-scroll"><ArrowDown size={15} /> A softer start begins here</div>
        </div>
        <div className="hero-search hero-search-enter"><SearchBar /></div>
      </section>

      <section className="trust-strip">
        <span><BadgeCheck size={17} /> Clear centre details</span><i /><span><Heart size={17} /> Care for every kind of day</span><i /><span><ShieldCheck size={17} /> Admin-verified providers</span>
      </section>

      <Reveal as="section" className="section services-section">
        <div className="section-topline"><SectionHeading eyebrow="Care that fits real life" title={<>A little help for<br /><em>every kind of day.</em></>} description="From your first daycare search to a last-minute care need, explore options that work for your family." /><Link className="section-link" to="/services">All services <ArrowRight size={16} /></Link></div>
        <div className="services-grid">{services.map((service) => <ServiceCard key={service.title} service={service} />)}</div>
      </Reveal>

      <section className="featured-section">
        <Reveal className="section featured-inner">
          <div className="featured-heading"><SectionHeading eyebrow="Good places to begin" title={<>Places with room<br />to <em>grow.</em></>} description="Explore approved childcare centres from our live directory. Sign in as a parent to request a booking." /><Link className="button button-outline" to="/find-daycare">Find your centre <ArrowRight size={16} /></Link></div>
          <div className="featured-grid">
            {centersLoading ? (
              [0, 1, 2].map((item) => (
                <div className="center-card center-card-skeleton" key={item} aria-hidden="true">
                  <div className="skeleton-media" />
                  <div className="skeleton-body"><span /><span /><span /></div>
                </div>
              ))
            ) : featuredCenters.length > 0 ? (
              featuredCenters.map((center) => <CenterCard key={center.id} center={center} compact />)
            ) : (
              <div className="featured-empty">
                <p>Approved childcare centres will appear here as providers complete verification.</p>
                <Link className="card-link" to="/register?role=provider">Register as a provider ↗</Link>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      <Reveal as="section" className="section why-section">
        <div className="why-art"><img src="/images/garden-play.jpg" alt="Children exploring a sunny backyard preschool garden" /><div className="why-art-label"><span>Little steps,</span><strong>big feelings.</strong></div><div className="why-doodle">✳</div></div>
        <div className="why-copy"><SectionHeading eyebrow="Why families choose us" title={<>The right care can<br />change <em>everything.</em></>} description="Choosing someone to care for your little one is a big feeling. We make the search a little calmer, clearer, and more human." />
          <div className="why-points">
            <div><span className="point-icon point-peach"><ShieldCheck size={19} /></span><p><b>Details you can explore</b><small>Understand hours, age groups, services, and verified centre capacity up front.</small></p></div>
            <div><span className="point-icon point-blue"><UsersRound size={19} /></span><p><b>Care that fits your day</b><small>Compare daytime, extended-hour, and 24×7 approved centres in one place.</small></p></div>
            <div><span className="point-icon point-mint"><Heart size={19} /></span><p><b>Made for real families</b><small>Manage child profiles and request bookings directly with verified providers.</small></p></div>
          </div>
        </div>
      </Reveal>

      <section className="how-section">
        <Reveal className="section"><SectionHeading eyebrow="A few little steps" title={<>From looking to <em>feeling good.</em></>} description="A simple way to start finding the kind of care that feels like a fit." align="center" /><div className="steps-grid">
          <article><span className="step-number">01</span><span className="step-icon step-peach"><span>⌕</span></span><h3>Tell us what you need</h3><p>Choose your location, timing, and little one’s age group.</p></article>
          <article><span className="step-number">02</span><span className="step-icon step-lavender"><span>♡</span></span><h3>Explore your options</h3><p>Compare verified profiles, hours, services, and transparent pricing.</p></article>
          <article><span className="step-number">03</span><span className="step-icon step-mint"><span>↗</span></span><h3>Take the next step</h3><p>Create a parent account to save child profiles and request bookings.</p></article>
        </div></Reveal>
      </section>

      <Reveal as="section" className="section role-portals-section" aria-labelledby="role-portals-title">
        <div className="role-portals-heading"><SectionHeading eyebrow="One platform, thoughtful tools" title={<>A little space for <em>everyone.</em></>} description="Choose the workspace that fits your role. Parent and provider workspaces are connected to your Little Steps account." /><Link className="section-link" to="/register">Create an account <ArrowRight size={16} /></Link></div>
        <RolePortalGrid />
      </Reveal>

      <Reveal as="section" className="section safety-section"><div className="safety-card"><div className="safety-icon"><ShieldCheck size={24} /></div><div><p className="eyebrow"><span /> A note about safety</p><h2>Feeling safe starts with <em>asking questions.</em></h2><p>Providers and centres undergo admin review before appearing in public search. Always visit, check credentials, and speak with a centre directly before choosing care.</p></div><Link to="/about" className="button button-outline">Our approach <ArrowRight size={16} /></Link></div></Reveal>

      <Reveal as="section" className="section testimonials-section"><SectionHeading eyebrow="Kind words, big feelings" title={<>Families, in their <em>own words.</em></>} align="center" /><div className="testimonials-grid">{testimonials.map((item) => <article className="testimonial-card" key={item.name}><div className="testimonial-stars"><Star /><Star /><Star /><Star /><Star /></div><p>“{item.quote}”</p><div className="testimonial-author"><span>{item.initials}</span><div><b>{item.name}</b><small>{item.place}</small></div></div></article>)}</div><p className="sample-note">Community stories from Little Steps families</p></Reveal>

      <Reveal as="section" className="closing-cta"><div className="cta-flower">✿</div><p className="eyebrow"><span /> Your next little step</p><h2>Care that feels right<br />is <em>closer than you think.</em></h2><p>Start exploring verified childcare options for your family.</p><Link className="button button-white" to="/find-daycare">Find care near you <ArrowRight size={17} /></Link></Reveal>
    </>
  )
}
