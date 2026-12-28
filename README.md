# QuoteGen

A library of quotes that names where each one comes from. Built for Assignment 1 of the Nexium AI-First Web Development Internship by Shahzeb Faisal.

![Home page](docs/home.png)

## Features

- 72 quotes in seven subjects, each with its book, play, poem, speech or letter
- A page-turning book, a bookshelf of authors and a card that turns in your hand (three.js)
- Search and filters by word, subject, author, period, form and translation; command palette (Ctrl K)
- A page for every quote and author, a quote-of-the-day calendar and reading history
- Saved quotes with private notes, collections, and your own quotes
- Optional accounts that keep all of that on the server, with read-only share links for collections
- Card studio: four shapes, five papers, three typefaces, download or copy as an image
- A list of famous lines that are often credited to the wrong person
- Text download, backup and restore, read aloud, light and dark themes

Without an account everything is saved in the browser. The library itself is a fixed list in `internship/app/lib/quotes.json`; there is no AI.

## Run it

The app is in the `internship` folder. Needs Node.js 20.9 or newer.

```bash
cd internship
npm ci
npm run dev        # http://localhost:3000, accounts use an in-memory database
```

```bash
npm run typecheck
npm test
npm run build
```

In development, set `PGLITE_DIR` to a folder to keep accounts between restarts. To try accounts with a production build on your own computer, set `QUOTEGEN_LOCAL_DB=1`.

## Deploy

On Vercel, set the project's root directory to `internship`. `internship/vercel.json` selects the Next.js preset.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` (or `POSTGRES_URL`) | Postgres for accounts. Use the pooled connection string. |

Tables are created on first use, all inside the `quotegen` schema. Without a database the site still works and the account page says that accounts are unavailable.

## Notes

- Translated lines are marked as translated; wording differs between editions.
- Passwords are stored as salted scrypt hashes; sessions are server-side and end on sign out or password change.
- There is no password reset by email yet.
- Without WebGL the 3D scenes fall back to flat views. With reduced motion, nothing animates.
- The course plan is in `30 Days Roadmap.txt`.
