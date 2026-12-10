import { ArrowRight, Baby, Building2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

const portals = [
  {
    to: '/dashboard',
    eyebrow: 'FOR FAMILIES',
    title: 'Parent space',
    description: 'Explore a sample family dashboard for children, care searches, and booking history.',
    action: 'Explore parent demo',
    icon: Baby,
    tone: 'lavender',
    demo: true,
  },
  {
    to: '/provider',
    eyebrow: 'FOR CHILDCARE TEAMS',
    title: 'Provider studio',
    description: 'Preview center management, sample availability, caregiver profiles, and analytics.',
    action: 'Explore provider demo',
    icon: Building2,
    tone: 'blue',
    demo: true,
  },
  {
    to: '/admin/login',
    eyebrow: 'AUTHORIZED TEAM',
    title: 'Admin console',
    description: 'Sign in to the server-protected admin workspace. An authorized account is required.',
    action: 'Admin sign in',
    icon: ShieldCheck,
    tone: 'peach',
    demo: false,
  },
]

export default function RolePortalGrid() {
  return (
    <div className="role-portal-grid">
      {portals.map(({ to, eyebrow, title, description, action, icon: Icon, tone, demo }) => (
        <article className={`role-portal-card role-portal-${tone}`} key={to}>
          <div className="role-portal-top">
            <span className="role-portal-icon"><Icon size={19} /></span>
            <span className="role-portal-label">{eyebrow}</span>
          </div>
          <h3>{title}</h3>
          <p>{description}</p>
          {demo && <span className="role-portal-demo">Sample dashboard · no live account required</span>}
          <Link className="role-portal-link" to={to}>{action}<ArrowRight size={15} /></Link>
        </article>
      ))}
    </div>
  )
}
