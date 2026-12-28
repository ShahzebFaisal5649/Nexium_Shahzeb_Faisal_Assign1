import Link from 'next/link'
import Desk from './components/Desk'
import Reveal from './components/Reveal'
import ShelfLazy from './components/ShelfLazy'
import CardPreview from './components/CardPreview'
import { DEFAULT_CARD } from './lib/card'
import { AUTHORS, QUOTES, TOPICS, cap } from './lib/quotes'

const card = (start: string) => QUOTES.find((q) => q.text.startsWith(start))!

export default function Home() {
  return (
    <>
      <Desk />

      <section className="wrap band">
        <Reveal className="split">
          <div>
            <h2>Start with what is on your mind</h2>
            <p className="muted">Seven subjects. Open one and read straight through.</p>
          </div>
          <ul className="index">
            {TOPICS.map((t) => {
              const list = QUOTES.filter((q) => q.topic === t)
              return (
                <li key={t}>
                  <Link href={`/quotes?topic=${t}`}>
                    <span className="index-name">{cap(t)}</span>
                    <span className="index-line">{list.reduce((a, b) => (a.text.length <= b.text.length ? a : b)).text}</span>
                    <span className="index-count">{list.length}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Reveal>
      </section>

      <section className="wrap band">
        <Reveal>
          <div className="band-head">
            <div>
              <h2>The shelf</h2>
              <p className="muted">{AUTHORS.length} sources, oldest first. Point at a spine to draw it out, open it to read.</p>
            </div>
            <Link className="btn" href="/authors">All authors</Link>
          </div>
        </Reveal>
        <ShelfLazy />
      </section>

      <section className="band band-dark">
        <div className="wrap split split-even">
          <Reveal>
            <h2>Give a line its own page</h2>
            <p>Pick the paper, type and shape, turn the card in your hand, then download it. The source goes on the card with the words.</p>
            <Link className="btn btn-gold" href="/studio">Open the card studio</Link>
          </Reveal>
          <Reveal className="fan" delay={120}>
            <CardPreview quote={card('Little strokes')} options={{ ...DEFAULT_CARD, paper: 'oxblood' }} />
            <CardPreview quote={card('Hope is the thing')} options={DEFAULT_CARD} />
            <CardPreview quote={card('Tread softly')} options={{ ...DEFAULT_CARD, paper: 'slate', font: 'italic' }} />
          </Reveal>
        </div>
      </section>

      <section className="wrap band">
        <Reveal className="split">
          <div>
            <h2>Keep what you read</h2>
            <p className="muted">Everything works without an account and is saved on this device. An account keeps it with you on any device.</p>
            <div className="row">
              <Link className="btn btn-solid" href="/account">Create an account</Link>
              <Link className="btn" href="/saved">Open my library</Link>
            </div>
          </div>
          <dl className="points">
            <div><dt>Collections</dt><dd>Group lines for a speech, a lesson or a hard week, order them and share a read-only link.</dd></div>
            <div><dt>Your own quotes</dt><dd>Write down what a teacher or grandparent said, with where you heard it.</dd></div>
            <div><dt>Notes</dt><dd>Add a private note to any saved line: why it mattered, or where you used it.</dd></div>
            <div><dt>Often misattributed</dt><dd>Famous lines that their supposed authors did not write. <Link href="/checked">See the list</Link>.</dd></div>
          </dl>
        </Reveal>
      </section>
    </>
  )
}
