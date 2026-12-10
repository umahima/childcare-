import { Link } from 'react-router-dom'
import { services } from '../data/centers.js'
import ServiceCard from '../components/ServiceCard.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

export default function Services() {
  return (
    <div className="page-content">
      <section className="page-intro"><p className="eyebrow"><span /> What we make space for</p><h1>Care for every kind<br />of <em>little day.</em></h1><p>From regular routines to the plans that change, explore a childcare option that could fit your family.</p></section>
      <section className="section services-page-grid">{services.map((service, index) => <article className="service-detail-card" key={service.title}><span className={`service-detail-number tone-${service.tone}`}>0{index + 1}</span><ServiceCard service={service} /><p className="service-detail-note">{service.detail}</p></article>)}</section>
      <section className="service-disclaimer"><div className="section"><SectionHeading eyebrow="A helpful first step" title={<>Explore first. Ask questions.<br /><em>Choose what feels right.</em></>} description="Our directory and availability examples are for demonstration. Please contact providers directly to confirm current services and policies." /><Link className="button" to="/find-daycare">Explore sample centres <span aria-hidden="true">↗</span></Link></div></section>
    </div>
  )
}
