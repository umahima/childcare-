import { useState } from 'react'
import { Clock3, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import SectionHeading from '../components/SectionHeading.jsx'
import { useNotice } from '../context/NoticeContext.jsx'

export default function Contact() {
  const [params] = useSearchParams()
  const [submitted, setSubmitted] = useState(false)
  const showNotice = useNotice()
  const centerName = params.get('center')

  function handleSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSubmitted(true)
    showNotice('Demo form validated. Your message was not sent.')
    event.currentTarget.reset()
  }

  return (
    <div className="page-content">
      <section className="page-intro contact-intro"><p className="eyebrow"><span /> We’re listening</p><h1>Let’s have a<br /><em>little chat.</em></h1><p>Questions, feedback, or just want to say hello? We’d love to hear what’s on your mind.</p></section>
      <section className="section contact-layout">
        <div className="contact-side"><SectionHeading eyebrow="Get in touch" title={<>Here for the <em>little things.</em></>} description="This sample site does not send messages. Use these demo details as a guide to the kinds of contact options a platform may provide." /><div className="contact-methods"><article><span><Mail size={18} /></span><div><b>Email us</b><a href="mailto:hello@littlesteps.example">hello@littlesteps.example</a></div></article><article><span><Phone size={18} /></span><div><b>Give us a ring</b><a href="tel:+910000000000">+91 00000 00000 <small>(demo)</small></a></div></article><article><span><Clock3 size={18} /></span><div><b>Little office hours</b><p>Monday–Friday · 9 am–5 pm</p></div></article><article><span><MapPin size={18} /></span><div><b>Find our nest</b><p>India · Sample location</p></div></article></div></div>
        <form className="form-card contact-form" onSubmit={handleSubmit}><div className="form-heading"><span><MessageCircle size={19} /></span><div><h2>Send a little note</h2><p>We’ll get back to you (in the demo, this stays right here).</p></div></div>{centerName && <p className="form-context">You’re asking about: <b>{centerName}</b></p>}<label>Your name<input name="name" required autoComplete="name" placeholder="e.g. Aanya Sharma" /></label><label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label><label>What’s on your mind?<select name="topic" required defaultValue=""><option value="" disabled>Choose a topic</option><option>Finding childcare</option><option>Provider registration</option><option>Feedback or something else</option></select></label><label>Your message<textarea name="message" rows="4" required minLength="10" placeholder="Tell us a little more..." /></label><button className="button button-full" type="submit">Validate demo form <span aria-hidden="true">↗</span></button>{submitted && <p className="form-success" role="status">Thanks — your form passed validation. It was not sent or stored.</p>}<p className="form-disclaimer">Demo only: submitting validates these fields in your browser; no message is sent or saved.</p></form>
      </section>
      <section className="section contact-faq"><SectionHeading eyebrow="A few quick answers" title={<>Before you <em>reach out.</em></>} /><div className="faq-list"><details><summary>Can you recommend a specific daycare?</summary><p>Our sample profiles are for demonstration. Please visit providers and confirm their services, credentials, and availability directly.</p></details><details><summary>Are messages and contact details real?</summary><p>No. Contact details and form interactions on this demo are illustrative and do not reach a real person.</p></details><details><summary>How can I list my childcare centre?</summary><p>You can explore the sample provider registration flow. It demonstrates the form only and does not create an account or listing.</p></details></div></section>
    </div>
  )
}
