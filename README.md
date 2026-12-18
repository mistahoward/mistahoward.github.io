# jayhoward.dev

This is the code behind my portfolio, [jayhoward.dev](https://jayhoward.dev). It's a Preact front end, a TypeScript API on Cloudflare Workers and a D1 database that holds nearly everything you read on the page.

Is that more than a portfolio needs? Absolutely. I'm a yak shaver, and this is the yak.

## What's in here

- **Projects, experience, skills and testimonials.** These all come out of the database, so I can fix a typo without a deploy. Testimonials come in through invite links.
- **A blog.** Posts are Markdown with tags. Comments use GitHub sign-in, with rate limits and a moderation check (Google's Perspective API) before anything gets posted.
- **The Pet Dex.** A handheld-style device full of my pets - stats, abilities, origin stories and a pixel sprite each.
- **An admin panel.** It opens with the Konami code. The code is only the doorbell though, the API still wants a secret before it changes anything.
- **A resume that updates itself.** I edit a Google Doc, and a [small Apps Script](scripts/resume-sync/README.md) commits the new PDF to this repo.
- **A project image maker.** [One script](scripts/project-image/make.mjs) puts screenshots into matching browser and phone frames, so I don't have to line them up by hand.

## What it's built with

| Part | Tools |
| --- | --- |
| Front end | Preact, TypeScript, Vite, Bootstrap 5, SCSS |
| API | TypeScript on Cloudflare Workers, itty-router, Drizzle ORM |
| Storage | Cloudflare D1 (SQLite) for content, R2 for pet images |
| Comment sign-in | Firebase Auth with GitHub |
| Tests | Playwright for the browser, Jest for units |
| Hosting | Cloudflare Pages and Workers, deployed on every merge to `main` |

## Where things live

```
frontend/    the site and the admin panel
backend/     the Worker, the database schema and its migrations
testing/     unit and browser tests, with their own package.json
scripts/     the resume sync and the project image maker
```

If you're going to poke around, start with [`ProjectList.tsx`](frontend/src/components/about/ProjectList.tsx), [`PetDex.tsx`](frontend/src/components/PetDex.tsx) or [`schema.ts`](backend/src/schema.ts). [`CLAUDE.md`](CLAUDE.md) has the detailed notes on how each piece works. It's written for Claude Code, but it works for people too.

## Running it locally

You'll need Node.js 20 or newer. You don't need a Cloudflare account, since the Worker and the database can both run on your machine.

**1. Install everything**

```bash
git clone https://github.com/mistahoward/mistahoward.github.io.git
cd mistahoward.github.io
npm run install:all
```

**2. Add your settings**

Copy `frontend/.env.example` to `frontend/.env`. It already points at the local Worker. The Firebase values only matter for signing in to comment, so the placeholders are fine. If you use your own Firebase project, also add its ID to `backend/.dev.vars` as `FIREBASE_PROJECT_ID`.

Then create `backend/.dev.vars` with any password you like for the admin panel:

```
ADMIN_SECRET=pick-something
```

**3. Set up the database**

From `backend/`:

```bash
npx wrangler d1 migrations apply portfolio-db --local
npx wrangler d1 execute portfolio-db --local --command "ALTER TABLE Testimonials ADD COLUMN relationship text NOT NULL DEFAULT ''"
npx wrangler d1 migrations apply portfolio-db --local
```

The first command is going to fail at `0005`, and that's expected. One column never got its own migration, so the second command adds it and the third one finishes the job.

**4. Start it**

In one terminal, from `backend/`:

```bash
npm run dev:local
```

In another, from the root:

```bash
npm run dev:frontend
```

The site is at `http://localhost:5173` and the API is at `http://localhost:8787`. Your database starts out pretty empty, so use the Konami code, press Enter and add a few things.

`npm run dev` from the root starts both at once, but it runs the Worker on Cloudflare against my account, so it won't work for you.

## Running the browser tests

With the Worker from step 4 still running, from `testing/`:

```bash
npm install
npx playwright install chromium
npx playwright test --project=chromium
```

Playwright starts the front end by itself. The Worker's unit tests run with `npm run test:backend`. The front end's Jest config is missing right now, so `npm run test:unit` won't run until it's back.

## License

MIT. Borrow whatever is useful.
