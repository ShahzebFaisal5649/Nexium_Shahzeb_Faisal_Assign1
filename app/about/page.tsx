import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'About' }

export default function About() {
  return (
    <section className="wrap page prose">
      <h1>About This Project</h1>
      <p>
        QuoteGen began as a small tool that gave three quotes for a topic. It is now a library you can search, save
        from, sort into collections and check.
      </p>
      <h2>How quotes are chosen</h2>
      <p>
        Each entry names the work it comes from. Lines that are widely shared but cannot be traced to their supposed
        author are left out, and some of them are listed on <Link href="/checked">Often misattributed</Link>.
        Translations differ between editions, and translated lines are marked as such. If you find a mistake, please
        report it from the <Link href="/contact">contact page</Link>.
      </p>
      <p>There is no AI here: searching matches topics, words and author names in a fixed list.</p>
      <h2>What is stored</h2>
      <p>
        Signed out, your saves, notes, collections, learning progress and own quotes stay in your browser. With an account
        they are stored on the server with your name, email and a salted hash of your password, along with any postcards
        you send. You can delete the account, and
        everything in it, from the <Link href="/account">account page</Link>.
      </p>
      <h2>Built with</h2>
      <p>Next.js, React, TypeScript, Postgres and three.js. Type is set in Libre Caslon and Libre Franklin.</p>
    </section>
  )
}
