import type { Metadata } from 'next'
import Link from 'next/link'
import Reveal from '../components/Reveal'

export const metadata: Metadata = { title: 'Often misattributed' }

const LINES = [
  ['We are what we repeatedly do. Excellence, then, is not an act but a habit.', 'Aristotle', 'Will Durant', 'The sentence is Durant’s own summary of Aristotle, in The Story of Philosophy (1926).'],
  ['I disapprove of what you say, but I will defend to the death your right to say it.', 'Voltaire', 'Evelyn Beatrice Hall', 'Hall wrote it to describe Voltaire’s attitude, in The Friends of Voltaire (1906).'],
  ['Well-behaved women seldom make history.', 'Marilyn Monroe and others', 'Laurel Thatcher Ulrich', 'It comes from the historian’s 1976 article on Puritan funeral sermons.'],
  ['Be the change you wish to see in the world.', 'Mahatma Gandhi', 'No confirmed author', 'It has not been found in Gandhi’s collected writings or speeches.'],
  ['The only thing necessary for the triumph of evil is that good men do nothing.', 'Edmund Burke', 'No confirmed author', 'It has not been found in Burke’s writings.'],
  ['Insanity is doing the same thing over and over and expecting different results.', 'Albert Einstein', 'No confirmed author', 'No source in Einstein’s work. The wording appears in print in the early 1980s, years after his death.'],
  ['Be yourself; everyone else is already taken.', 'Oscar Wilde', 'No confirmed author', 'It has not been found in Wilde’s works or letters.'],
]

export default function Checked() {
  return (
    <section className="wrap page">
      <h1>Often misattributed</h1>
      <p className="lede">Lines that travel under famous names. None of them is in the library under that name.</p>
      <ol className="entries">
        {LINES.map(([text, claimed, actual, note]) => (
          <li key={text}>
            <p className="entry-topic">Credited to <s>{claimed}</s></p>
            <Reveal>
              <blockquote>{text}</blockquote>
              <p className="attribution"><strong>{actual}.</strong> {note}</p>
            </Reveal>
          </li>
        ))}
      </ol>
      <p className="pad">Found a source we missed? <Link href="/contact">Tell us</Link>.</p>
    </section>
  )
}
