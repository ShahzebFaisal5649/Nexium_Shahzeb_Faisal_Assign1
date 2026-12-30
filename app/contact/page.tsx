import type { Metadata } from 'next'
import { Suspense } from 'react'
import ContactForm from './ContactForm'

export const metadata: Metadata = { title: 'Contact' }

export default function Contact() {
  return (
    <section className="wrap page prose">
      <h1>Contact Us</h1>
      <p>Found a wrong attribution, or know a line that belongs here? This opens a draft of a public GitHub issue for you to review and post. Do not put private details in it.</p>
      <Suspense>
        <ContactForm />
      </Suspense>
    </section>
  )
}
