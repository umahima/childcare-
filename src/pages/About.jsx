import { ArrowRight, Heart, Leaf, ShieldCheck, Sparkles, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import SectionHeading from '../components/SectionHeading.jsx'

const values = [
  { Icon: Heart, title: 'Care comes first', text: 'Every family deserves to feel heard, respected, and supported.' },
  { Icon: Sparkles, title: 'Little details matter', text: 'Clear information helps families ask better questions and make thoughtful choices.' },
  { Icon: UsersRound, title: 'Better, together', text: 'Childcare works best when families and caregivers build trust together.' },
]

export default function About() {
  return (
    <div className="page-content">
      <section className="page-hero about-hero"><div><p className="eyebrow"><span /> Our story</p><h1>A softer start<br />for <em>every family.</em></h1><p>We believe finding childcare should feel less like a leap of faith and more like the beginning of a conversation.</p></div><div className="about-hero-image"><img src="/images/studio-play.jpg" alt="Young children painting in a sunlit creative studio" /><span className="about-image-note">A little more<br />room to wonder <span>✿</span></span></div></section>
      <section className="section story-section"><div className="story-label"><span>01</span><p>Why Little Steps</p></div><div className="story-copy"><SectionHeading eyebrow="The heart of it" title={<>Finding care is a big thing.<br /><em>It can start small.</em></>} /><p>Between work, family, and everything in between, care needs can change from one day to the next. Little Steps is a thoughtful place to explore childcare options, understand what each centre offers, and decide what questions to ask next.</p><p>This is a sample frontend experience. Centre names, reviews, prices, and safety details are illustrative only—not verified listings or live availability.</p></div></section>
      <section className="mission-section"><div className="section mission-grid"><article><div className="mission-icon"><Heart size={20} /></div><p className="eyebrow">Our mission</p><h2>Make the search for care a little more <em>human.</em></h2><p>Bring useful details together so families can explore options with more confidence and less guesswork.</p></article><article><div className="mission-icon mission-icon-lavender"><Leaf size={20} /></div><p className="eyebrow">Our vision</p><h2>A world where every little one has room to <em>flourish.</em></h2><p>Support a kinder, more connected childcare journey for families and caregivers alike.</p></article></div></section>
      <section className="section values-section"><SectionHeading eyebrow="What guides us" title={<>A few things we <em>believe.</em></>} align="center" /><div className="values-grid">{values.map(({ Icon, title, text }) => <article key={title}><span><Icon size={20} /></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="safety-note-section"><div className="section safety-card"><div className="safety-icon"><ShieldCheck size={24} /></div><div><p className="eyebrow"><span /> Our safety promise</p><h2>Honest information is part of <em>care.</em></h2><p>We don’t claim that sample profiles are independently screened. Before choosing a provider, arrange a visit, check references and certifications, and confirm policies directly.</p></div><Link className="button button-outline" to="/contact">Talk to us <ArrowRight size={16} /></Link></div></section>
    </div>
  )
}
