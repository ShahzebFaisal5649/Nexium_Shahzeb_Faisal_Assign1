# QuoteGen

A small library of quotes that names where each one comes from. Built for Assignment 1 of the Nexium AI-First Web Development Internship by Shahzeb Faisal.

![Home page](docs/home.png)

## Features

- 42 quotes in seven topics, each with its book, play, speech or letter
- Search by topic, word, author or work
- Quote of the day, and an open book (three.js) that turns a page for the next quote
- Save quotes and add your own (kept in the browser), download them as text
- Copy, share, read aloud, or download a quote as an image
- Light and dark themes, keyboard arrows on the home page

There is no AI or server-side data: the quotes are a fixed list in `internship/app/lib/quotes.json`.

## Run it

The app is in the `internship` folder. Needs Node.js 20.9 or newer.

```bash
cd internship
npm ci
npm run dev        # http://localhost:3000
```

```bash
npm run typecheck
npm test
npm run build
```

## Deploy

On Vercel, set the project's root directory to `internship`. `internship/vercel.json` selects the Next.js preset.

## Notes

- Translated lines are marked as translated; wording differs between editions.
- Without WebGL the book is replaced by a plain panel. With reduced motion, pages change without animating.
- The course plan is in `30 Days Roadmap.txt`.
