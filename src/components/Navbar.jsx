import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

const links = [
  { to: '/find-daycare', label: 'Find care' },
  { to: '/services', label: 'Our services' },
  { to: '/about', label: 'About us' },
  { to: '/pricing', label: 'Pricing' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="Little Steps home">
          <span className="brand-mark"><span /></span>
          <span className="brand-name">little steps<span className="brand-period">.</span><small>care, with heart</small></span>
        </Link>
        <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
        <nav className={`main-nav ${menuOpen ? 'main-nav-open' : ''}`} aria-label="Main navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} onClick={closeMenu} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              {link.label}
            </NavLink>
          ))}
          <div className="nav-actions">
            <Link to="/login" className="nav-login" onClick={closeMenu}>Log in</Link>
            <Link to="/register" className="button button-small" onClick={closeMenu}>Join Little Steps <span aria-hidden="true">↗</span></Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
