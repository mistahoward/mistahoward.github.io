# Portfolio (jayhoward.dev)

Jay's portfolio site: a Preact frontend and a Cloudflare Worker backend, with every piece of content stored in a Cloudflare D1 database.

**This repo is public on GitHub** (`mistahoward/portfolio`), and so is this file. Nothing private goes in it: no home-network addresses, nothing about the household, nothing about the job search.

**The root `README.md` is for visitors**, in Jay's own voice: what the site is, what it's built with and how to run it locally. When a change here affects any of that, update it too. The details stay in this file.

## Layout

| Path | What it is |
| --- | --- |
| `frontend/` | Preact + Vite + TypeScript, Bootstrap 5, SCSS. `VITE_API_URL` points it at the backend (see `frontend/.env.example`). |
| `frontend/src/components/about/ProjectList.tsx` | The Projects section: how each project card is drawn. |
| `frontend/src/components/PetDex.tsx` | The Pet Dex, a handheld-style device: the screen, pages and grid are in `petdex/`, field parsing in `utils/petdex.ts`, the optional bleeps in `utils/usePetDexSound.ts`, and the styles in `styles/_petdex.scss` (classes prefixed `pd-`). |
| `frontend/src/components/admin/` | The admin panel: `AdminPanel.tsx`, one form per content type in `forms/`, and the lists in `managers/`. |
| `frontend/src/utils/iconMap.ts` | The technology icons and their labels, used by projects and experience. |
| `frontend/public/` | Served as-is: `resume.pdf`, `portrait.jpg`, the project card images in `projects/`, the hosted email signature in `email/`, and the favicons. Jay's resume-sync Apps Script commits `resume.pdf` to `main` by itself whenever his resume Google Doc changes, so never replace it by hand. |
| `backend/src/index.ts` | The Worker. `routes/public.ts` is what the site reads, `routes/admin.ts` is the admin panel's create, update and delete routes, and `routes/comments.ts` is blog comments. |
| `backend/src/schema.ts` | Every table, in Drizzle. |
| `backend/migrations/` | D1 migrations. |
| `backend/wrangler.toml` | Bindings: D1 `portfolio-db` and the R2 bucket `pet-images`. |
| `scripts/project-image/` | Makes the project card images in the site's one style (see Project images below). |
| `testing/` | Jest unit tests and Playwright end-to-end tests, with their own `package.json`. `TESTING.md` explains them. |

## Content lives in the database, not the code

Projects, experience, skills, certifications, testimonials, blog posts, the Pet Dex and the About Me text are all rows in D1. Jay edits them himself in the admin panel on the live site. It opens with the Konami code followed by Enter (`frontend/src/utils/konami.ts`) and asks for the admin secret (`ADMIN_SECRET`, checked in `backend/src/middleware/auth.ts`).

When content needs to change, write out the values for Jay to paste into the admin form, field by field. Never change content by editing the database or writing a migration. The one exception is the migration that first moves hard-coded copy into a new table, which seeds it with the text the code had (as `010_site_content.sql` did for About Me).

- **About Me** is Markdown in the `SiteContent` table under the key `about`. The site reads it from `GET /api/content/about`, and the admin panel's "About Me" section saves it with `PUT /api/admin/content/about`, with a live preview that uses the site's own component (`AboutMeText` in `frontend/src/components/about/AboutMe.tsx`). A blank line starts a new paragraph. To make other copy editable the same way, add its key to `SITE_CONTENT_KEYS` in `backend/src/schema.ts`.
- **New Pet Dex pets:** `/petdex-entry` (`.claude/skills/petdex-entry/`) writes every field for the admin form and the image prompt for the pet's pixel sprite. Jay's original Gemini gem is saved next to it. Personality Traits and Special Abilities are quoted, comma-separated lists (`"One","Two"`, and a JSON array also works), each ability reads `"Move Name: what it does"`, and Stats is a JSON object of `hp`, `attack`, `defense` and `speed`. Sprites are 61–64px transparent PNGs facing left.
- **Blog tags** become filter tabs once 2 or more published posts share them, 6 tabs at most (`topicOptions` in `frontend/src/utils/blogList.ts`). Other tags still show on their posts and match the search box.
- **The admin lists use the same order as the site:** experience by start date and certifications by issue date, newest first.
- **The admin project list filters by type** (All, Personal, Professional, Academic). "Add New Project" starts on the type being shown. The site's Projects section uses the same options, from `frontend/src/utils/projectTypes.ts`.
- **Dates** are stored as plain `YYYY-MM-DD` text. Show them through `parseDate` or `formatDate` in `frontend/src/utils/ui.ts`, never `new Date(text)`. That reads the date as midnight UTC, which is the day before in US time zones.

## Comment sign-in

Commenters sign in with GitHub through Firebase. The Worker checks every token itself in `backend/src/utils/firebase-token.ts`, and the comment routes use only what that returns, never identity fields from the request body.

- **The admin badge** goes to Jay's GitHub account id (`backend/src/utils/github.ts`), which Firebase puts in the token under `firebase.identities`. Names, emails and pictures can't be used for this, because people can edit them.
- **The GitHub username and name** come from GitHub, looked up by account id when someone comments. The token has no username, and its name is the one GitHub had when that person first signed in, which Firebase never updates. When GitHub doesn't answer, the saved username and name stay.
- **The Firebase project** is set in `backend/src/middleware/auth.ts`. `FIREBASE_PROJECT_ID` overrides it for local testing.

## Project cards

These are the fields on the admin form's "Add New Project", and how a card shows each one:

| Field | How the card uses it |
| --- | --- |
| **Name** (required) | The card's title. |
| **Project Type** (required) | `personal`, `professional` or `academic`. The list runs professional, then personal, then academic, with no group headings. It shows as a small label on the card, and the filter buttons follow these types. |
| **Feature this project** | A checkbox. The picked project is the large featured card at the top, even with no image or highlights. Each type has one pick, and picking another project of that type replaces it. "All" is led by whichever pick was made last. A view with no pick features one automatically (see Image URL). To make an older pick lead "All" again, untick it, save, then tick it and save. Stored as `featured_at`. |
| **Description** | Plain text, and the line breaks show, so a blank line starts a new paragraph. A closed card shows only the first paragraph, cut to 3 lines (5 on the featured card), with a "Read more" button, so the first sentence or two has to carry the pitch. |
| **GitHub URL** | Adds a GitHub button and a stars badge. Leave it blank for a private repo, which hides both. The column is `NOT NULL`, and the form sends an empty string. |
| **Live URL** | Adds a "Live demo" link. |
| **Technologies** | Comma-separated. Each entry is either a key from `iconMap` (`SiReact`, `FaPython`) or a label from `iconNameToLabel` (`React`, `Claude Code`), and either way it gets that icon. Case and spaces don't matter for a label. Anything else shows as plain text with no icon. A closed card shows the first 3 (5 on the featured card), then "+N". |
| **Image URL** | Optional, and has to be a full URL. Make the image as Project images below says. When no project in the view is picked with "Feature this project", the newest one with an image or highlights is the large featured card at the top. When nothing in the current filter has either, the newest project is featured anyway, with a panel of its technology icons where the image would be. Search results only feature a project with an image or highlights. On any other project the image shows only once the card is open. |
| **Highlights** | Optional, for work that can't be shown in a screenshot. Up to 3 results, one per line, as `90% \| performance increase`: a short result, a `\|`, then what it means. On the featured card they fill the image side, the first one largest, unless the project also has an image. On any other project they show only once the card is open. |
| **NuGet Package ID** | Adds the package's version and download badges. |

- **Layout:** the featured card, then 3 cards, then compact rows that open into the full card. A click anywhere on a card opens or closes it. An opened card takes the full width of the section, at the start of its row. 3 rows show until "Show all N projects" is pressed.
- **Order:** newest first by `created_at` within each type (`routes/public.ts`), with no manual ordering apart from the featured card. To put a card ahead of the others of its type, create it last.
- **Search** matches the name, the description and the technologies, by key or label.
- **Experience entries** take Technologies the same way.

### Adding a technology icon

The icons come from `react-icons` (5.5). In `frontend/src/utils/iconMap.ts`, import the icon, add it to `iconMap`, and give it a label in `iconNameToLabel`. `renderIcon` also looks icons up by label, so any card that already lists that technology by its plain name gets the icon once the change deploys, with no card edits. Pick the label to match how the cards already write it.

## Project images

Every project image uses the same style (Jay, 2026-12-15), so the Projects section reads as one set. Make it with `scripts/project-image/make.mjs`, never by hand or with another mockup tool:

```
node scripts/project-image/make.mjs --desktop board.png --front phone.png --time 4:36 --out project.png
node scripts/project-image/make.mjs --front today.png --back detail.png --time 4:36 --out project.png
```

It uses Playwright from `testing/`, so run `npm install` and `npx playwright install chromium` there once.

- **Size:** 1600 × 1000 PNG. The featured card shows images at 16:10, so nothing is cropped there. An opened card that isn't featured shows the whole image too.
- **Background:** the script's orange glow, `#fdba74` to `#f97316` to `#ea6a0c`. It's the same for every project, whatever that project's own colors are. No text, logos or extra shapes on it.
- **Layout:** a project with both a desktop and a phone layout gets one browser window with a phone in front of it: the everyday screen in the window, and the most striking screen on the phone. A phone-only project gets two phones: the everyday screen in front, tilted 3° left, and the most striking one behind it, tilted 5° right. A desktop-only project gets the browser window alone, centered. Phones run off the bottom edge. A project with no screen to show gets no image: the card has its own panel for that.
- **The phone has to look like a phone, not a picture with a border.** The script draws the even bezel, the matching corner curves, the metal rim, the side buttons, the camera cutout, the status bar and the home bar. The status bar and home bar take their colors from the top and bottom edges of the screenshot.
- **Screenshots:** real screens from the running app, never drawings. Phone screens are captured with a 390 × 756 viewport at 3x, which leaves room for the two bars, and desktop screens with a 1280 × 756 viewport at 2x. The script refuses any other shape. Both screens use the same theme, and `--time` has to fit the times shown on them.
- **Content:** made-up people and data, never a real person's name, home, health, money or work data, and no secrets. Show the app partway through use, not empty.
- **Where it goes:** `frontend/public/projects/<project>.png`, committed to this repo. Once that's on `main`, the Image URL is `https://jayhoward.dev/projects/<project>.png`. Jay pastes it into the card's form.
- **Before it's used,** look at the finished image at full size, and at about 600px wide, which is how the featured card shows it. Nothing important may sit behind the front phone.

To change the style, change the script and this section together, then remake the images already on the site so they still match.

## Commands

From the root:

- `npm run install:all`: install everything (root, `frontend/`, `backend/`). `testing/` installs on its own.
- `npm run dev`: the frontend (Vite) and the Worker together. The Worker runs `wrangler dev --remote`, on Cloudflare against remote bindings, so check what it's bound to before testing writes. `npm run dev:local` in `backend/` keeps everything local.
- `npm run lint`: run before committing.
- `npm run format:check`: most of `frontend/src` already fails it. Don't reformat files you aren't otherwise changing, so diffs stay readable.
- `npm run build`: type-checks the backend and builds the frontend.
- In `testing/`: `npm run test:backend`, `npm run test:e2e`. `npm run test:unit` stops at the frontend tests, whose Jest config is missing. Name config files `.cjs` or `.ts`, because `.gitignore` skips `*.js`.

From `backend/`:

- `npm run db:generate` makes a migration from `schema.ts`, and `npm run db:migrate` applies it locally.
- `npm run db:migrate:remote` changes the live database. Ask Jay before running it.
- `npm run deploy` deploys the live Worker by hand. It's rarely needed, since a merge to `main` deploys the Worker anyway (see Deploying below). Ask Jay before running it.

**Migrations:** the newer hand-written ones use three-digit names (`009_...`, `010_...`), so they sort after the four-digit `0000`-`0008`. Don't trust a migration run on a fresh database: the old ones don't replay cleanly (`0005_testimonial_status.sql` fails on an empty DB). Before Jay applies migrations to the live database, have him run `npx wrangler d1 migrations list portfolio-db --remote` and check that only the new file is unapplied. If older ones show up, apply just the new file with `wrangler d1 execute portfolio-db --remote --file=...` instead.

**Testing locally:** `.claude/launch.json` (on Jay's PC, not in git) has `backend-local`, which runs the Worker on port 8788 against a local D1 with a throwaway admin secret, and `frontend-local-api`, which points Vite at it on port 5181. The plain `frontend` config reads the live API. To set up the local D1, run `npx wrangler d1 execute portfolio-db --local --file=...` for the tables you need.

## Deploying

Both halves deploy by themselves when a commit lands on `main`. The setup lives in Cloudflare, not in this repo.

- **Frontend:** Cloudflare Pages, project `portfolio-frontend`, serves jayhoward.dev. It builds a preview for every PR, and the Cloudflare bot posts the preview URL on the PR. Preview builds don't have `VITE_API_URL` set (checked 2026-12-17), so every section that loads data shows an error there. To check a change with real content, build locally with `VITE_API_URL` set to the live Worker and serve it on port 5173.
- **Worker:** Cloudflare Workers Builds deploys `portfolio-backend` at the same moment.
- **GitHub Pages** also deploys on every push and serves `mistahoward.github.io/portfolio`. That isn't the live site, so ignore it.

**Migrations don't run on deploy.** When a PR needs one, Jay applies it to the live database before merging (see Migrations above). The Worker and frontend then ship together on merge.

To check a deploy finished, look at the merge commit's checks (`gh api repos/mistahoward/portfolio/commits/<sha>/check-runs`). Then compare the `assets/index-*.js` bundle that jayhoward.dev serves with the one on the Pages preview. The live site can lag the green check by a minute.

## Package updates

Dependabot watches this repo (`.github/dependabot.yml`). It opens a PR as soon as there's a fix for a security warning, and one grouped PR a month for routine minor and patch updates, separately for the root and `testing/`. Major versions are left to do by hand.

- **A merge deploys the live site,** so check that a Dependabot PR's Cloudflare builds pass, and run the site locally for anything that ships, before merging it.
- **Run `npm audit --omit=dev`** to see only the warnings in code that ships. The rest are in the build, lint and test tools.
- **`drizzle-orm` and `drizzle-kit` have to sit in the same `node_modules`,** or `npm run db:generate` says "Please install latest version of drizzle-orm".

## Git

- Branch from `main` and open a PR on GitHub. Branches use `content/`, `fix/` and `feat/` prefixes.
- Commit messages are short and prefixed the same way: `content: ...`, `fix: ...`, `feat: ...`.
