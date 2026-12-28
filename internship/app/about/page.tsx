import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'About' }

export default function About() {
  return (
    <section className="prose">
      <h1>About This Project</h1>
      <p>
        QuoteGen began as Assignment 1 of the Nexium AI-First Web Development Internship: ask for a topic, get three
        quotes. It is now a small library you can search, save from and check.
      </p>
      <h2>How quotes are chosen</h2>
      <p>
        Each entry names the work it comes from. Lines that are widely shared but cannot be traced to their supposed
        author were removed. Translations differ between editions, and translated lines are marked as such. If you find a
        mistake, please report it from the contact page.
      </p>
      <p>There is no AI here: searching matches topics, words and author names in a fixed list.</p>
      <h2>Learning objectives of the assignment</h2>
      <ul>
        <li>Next.js project structure and file-based routing</li>
        <li>The App Router, with server and client components</li>
        <li>Responsive, accessible styling</li>
      </ul>
      <h2>Built with</h2>
      <p>Next.js, React, TypeScript and three.js. Type is set in Newsreader and Public Sans.</p>
    </section>
  )
}
