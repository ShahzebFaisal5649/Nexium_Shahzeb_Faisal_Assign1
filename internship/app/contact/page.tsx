import type { Metadata } from 'next'
import ContactForm from './ContactForm'

export const metadata: Metadata = { title: 'Contact' }

export default function Contact() {
  return (
    <section className="prose">
      <h1>Contact Us</h1>
      <p>Found a wrong attribution, or know a line that belongs here? This opens a draft issue on GitHub for you to review and post.</p>
      <ContactForm />
    </section>
  )
}
