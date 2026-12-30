# QuoteGen

A library of quotes that names where each one comes from. By Shahzeb Faisal.

Live: https://quotegen-ai.vercel.app. Full documentation: [docs/QuoteGen-Documentation.pdf](docs/QuoteGen-Documentation.pdf).

![Home page](docs/home.png)

## Features

- 72 quotes in seven subjects, each with its book, play, poem, speech or letter
- A page-turning book on a reading stand, a bookshelf of authors and a card that turns in your hand (three.js)
- Search and filters by word, subject, author, period, form and translation; command palette (Ctrl K)
- A page for every quote and author, a quote-of-the-day calendar and reading history
- Saved quotes with private notes, collections and your own quotes
- **Learn by heart**: practise a line with words missing; it comes back after 1, 3, 7, 14 and 30 days
- **Postcards**: send a line with your own message as a link, and delete it later
- **Present and print**: show a collection full screen one line at a time, or print it as a booklet
- Card studio: four shapes, five papers, three typefaces, download or copy as an image
- Optional accounts, read-only share links for collections, text download, backup and restore, read aloud, light and dark themes
- A list of famous lines that are often credited to the wrong person

Without an account everything except postcards is saved in the browser. The library is a fixed list in `app/lib/quotes.json`; there is no AI.

## Run it

Needs Node.js 20.9 or newer.

```bash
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

`vercel.json` selects the Next.js preset; keep the Vercel project root at the top of the repo.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` (or `POSTGRES_URL`) | Postgres for accounts. Use the pooled connection string. |

Tables are created and updated on first use, all inside the `quotegen` schema. Without a database the site still works and the account page says that accounts are unavailable.

## Limits

- Translated lines are marked as translated; wording differs between editions.
- No email is sent and addresses are not verified. A forgotten password is reset on the account page with a one-time recovery code, shown at sign-up, after each reset, or made while signed in. Without the code the account cannot be recovered.
- The contact page opens a public GitHub issue; there is no private channel.
- Anyone with a postcard or share link can open it.
- Practice is self-marked: the app does not check what you say.
- Without WebGL the 3D scenes fall back to flat views. With reduced motion, nothing animates.
