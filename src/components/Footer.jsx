import { Link } from 'react-router-dom'
import { ArrowUpRight, Camera, BriefcaseBusiness, MapPin } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand-block">
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark"><span /></span>
            <span className="brand-name">little steps<span className="brand-period">.</span><small>care, with heart</small></span>
          </Link>
          <p>Because finding care should feel a little easier.</p>
          <div className="footer-socials"><a href="https://www.instagram.com/" aria-label="Instagram"><Camera size={17} /></a><a href="https://www.linkedin.com/" aria-label="LinkedIn"><BriefcaseBusiness size={17} /></a></div>
        </div>
        <div className="footer-column"><h3>Explore</h3><Link to="/find-daycare">Find a centre</Link><Link to="/services">Our services</Link><Link to="/pricing">Pricing</Link></div>
        <div className="footer-column"><h3>Little Steps</h3><Link to="/about">About us</Link><Link to="/contact">Contact</Link><Link to="/register">Become a provider</Link><Link to="/dashboard">Parent dashboard demo</Link><Link to="/provider">Provider dashboard demo</Link></div>
        <div className="footer-note"><span className="footer-note-icon"><MapPin size={18} /></span><p>Made with care for little ones and the people who love them.</p><Link to="/contact">Say hello <ArrowUpRight size={14} /></Link></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Little Steps. All little steps welcome.</span><span>Sample platform · No real bookings or payments</span></div>
    </footer>
  )
}
