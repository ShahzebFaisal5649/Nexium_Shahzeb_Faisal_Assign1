import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="wrap page empty">
      <h1>That page is not on the shelf.</h1>
      <p>The link may be old or mistyped.</p>
      <Link className="btn btn-solid" href="/quotes">Go to the library</Link>
    </section>
  )
}
