# AGENTS.md — LPN Foundation website (operating manual)

> Part of the LPN product family — module map: `~/Documents/ChatGPT/LPN/README.md` (website = M1; intake/Right Guide/brand are siblings).

> Read this first, every session. It is the source of truth for how the site is
> built, shipped, and kept healthy. `PROJECT.md` (May 2026) and `current.md` are
> historical handoffs — trust this file where they disagree. When you change how
> the site works, update this file in the same commit.

## 1. What this is

The new website of the **Labour Rights Promotion Network (LPN) Foundation** —
Thai anti-trafficking / migrant-worker-rights NGO — replacing the Wix site at
`https://www.lpnfoundation.org`. Bilingual Thai/English. The owner (Visarut) is
the sole editor and the developer's client; LPN staff review content.

| Thing | Where |
|---|---|
| Repo | `/Users/visarutsankham/Documents/ChatGPT/LPN/website` |
| GitHub | `visarutforthaipbs/lpn-foundation-2026` — `main` = production |
| Vercel project | `lpn-foundation-2026` (team `visarutforthaipbs-projects`, id `prj_24MUqLWExDawMuLv5icZSeAtlDOQ`) |
| Live Vercel URL | `https://lpn-foundation-2026.vercel.app` (`/th`, `/en`, `/admin`) |
| Public domain | `https://www.lpnfoundation.org` — **still on Wix** (DNS cutover not done; see §7) |
| Database | Neon Postgres `ep-divine-term-ap7h6e9y` / `neondb` (us-east-1) — **one DB for everything, see §5** |
| Media | Vercel Blob (`@payloadcms/storage-vercel-blob`, `addRandomSuffix: true`) |
| Local dev | `pnpm dev` → `http://localhost:3000` (often already running from a previous session — check `lsof -iTCP:3000`) |

## 2. Stack (locked — do not re-litigate)

Next.js 16 (App Router) + Payload 3 in one repo (admin at `/admin`, API at
`/api`), React 19, Tailwind v4, next-intl 4 (`/en`, `/th`, default locale `en`
in BOTH `src/i18n/routing.ts` and `src/payload.config.ts`), Phosphor icons
(`@phosphor-icons/react`, `/ssr` in server components; names per
`~/Documents/ChatGPT/LPN/brand/assets/icons/icons.json`).
Fonts: IBM Plex Sans + IBM Plex Sans Thai (+ Looped for `.prose-lpn`), all SIL OFL,
self-hosted in `public/fonts/` via next/font/local — never Google Fonts at runtime,
never DB Helvethaica X (LPN holds no licence). pnpm 12, Node 20+
(use `/usr/local/bin/node`; nvm also has 22/24).

## 3. File map

```
src/
  app/(frontend)/[locale]/        one folder per route: page.tsx, about, blog, post/[slug],
                                  get-help, our-work, impact, stories(/[slug]), donate(/preview),
                                  contact, projects, services, team, [slug] (CMS pages)
  app/(frontend)/styles.css       THE design system: @theme tokens, type scale, .btn/.card/
                                  .glass-*/.tactile-* components, legacy-utility remap, dark mode
  app/(payload)/                  Payload admin + API routes (template — rarely touched)
  app/sitemap.ts, robots.ts       dynamic sitemap (~111 URLs), robots
  collections/                    Users Media Pages Posts Authors Categories TeamMembers
                                  ImpactMetrics Reports Stories   (all localized en/th)
  globals/Header.ts, Footer.ts    nav + hotlines + socials (editable in /admin; both keep version history)
  access/roles.ts                 3 roles: admin / approver / editor (users.role, saved in the JWT) — see docs/EDITOR-GUIDE.md
  blocks/index.ts                 page-builder blocks; rendered by components/RenderBlocks.tsx
  components/                     SiteHeader, SiteFooter, MobileMenu, LocaleSwitcher, ui.tsx
                                  (Section/Container/ButtonLink/StatBand/CtaBand/Eyebrow),
                                  MediaImage, RichText, ReportLibrary, PartnerTimeline, …
  lib/api.ts                      ALL Payload reads (getPosts/getPage/…): field-level `select`,
                                  per-locale `language` filter on posts
  lib/content.ts                  hard-coded fallbacks: HOTLINES, OFFICE, SOCIALS, FACEBOOK_URL
  content/*.ts                    static copy for about/services/projects (not in CMS)
  migrations/                     Payload migrations (8, latest 20261116_230000 roles) — prod uses these
  seed/                           one-off scripts: seed.ts, migrate-blog.ts (Wix), repair-media.ts,
                                  seed-prd-*.ts, clean-blog-posts.ts; loadenv.ts loads .env+.env.local
  i18n/                           routing.ts, request.ts, navigation.ts (use ITS Link, not next/link)
  proxy.ts                        next-intl middleware (Next 16 name) — must not catch /admin or /api
messages/{en,th}.json             UI chrome strings
docs/                             DEPLOY.md, DESIGN-GUARDRAILS.md, design-audit.md (HIG audit 2026-10-18),
                                  EDITOR-GUIDE.md, PRD-2026.md, PRD-IMPLEMENTATION-STATUS.md,
                                  MIGRATION-STATUS.md, US-GIVING-SETUP.md, POSITIONING-STRATEGY.md
scripts/health_check.py           read-only weekly check (stdlib). Exit 1 on FAIL.
```

## 4. Commands

```bash
pnpm install                       # after pulling package.json changes
pnpm dev                           # dev server :3000, WEBPACK (uses .env.local → Neon, see §5)
pnpm exec tsc --noEmit             # type-check  (must pass before any commit)
pnpm lint                          # eslint      (0 errors; ~19 warnings in seed/ are known)
pnpm build                         # full prerender (~100 static pages), needs DB access
pnpm generate:types                # after ANY collection/global/field change → src/payload-types.ts
pnpm payload migrate:create        # after schema change → commit the file in src/migrations/
pnpm payload migrate:status        # which migrations the DB has
pnpm audit:posts                   # blog content sanity (--check)
/usr/bin/python3 scripts/health_check.py [--quick] [--json]
# HIG design matrix (11 routes × 390/1280 × light/dark) against the dev server:
/usr/local/bin/python3 ~/.hermes/shared-skills/creative/apple-hig-design/scripts/hig_audit_matrix.py \
  http://localhost:3000 <outdir> --wait 4000 --routes '{"home":"/th","blog":"/th/blog",...}'
```

Run project commands with `env -u PYTHONPATH -u VIRTUAL_ENV` when launched from
a Hermes shell (the Hermes venv poisons tsx/node-gyp otherwise).

## 5. Environments & the database trap

- `.env` (gitignored): `PAYLOAD_SECRET`, `DATABASE_URL` = local `127.0.0.1/lpn`
  (that local DB **does not exist** on the running postgresql@16), Wix keys.
- `.env.local` (gitignored, from `vercel env pull`): `DATABASE_URL`,
  `DATABASE_URL_UNPOOLED`, `BLOB_READ_WRITE_TOKEN` → **Neon production**.
  Next.js loads `.env.local` over `.env`, so **`pnpm dev` and `/admin` on
  localhost read and write the production database and production Blob store.**
- Vercel has the same Neon DB in production, preview AND development envs.
  There is no staging database. Treat every write — seed scripts, `/admin`
  edits, `payload migrate`, `migrate:blog` — as a production write.
- Seed scripts use `src/seed/loadenv.ts`; `tsx` scripts do NOT auto-load
  `.env.local` unless they import it — that mismatch caused the 2026 media 404s.
- Vercel prod env also carries `WIX_API_KEY`/`WIX_SITE_ID` (migration only) and
  the full Neon `POSTGRES_*`/`PG*` set from the integration.

## 6. Ship / verify / roll back

1. Branch → change → `tsc` + `lint` pass → for visual changes run the HIG matrix
   and compare before/after → commit as `Visarut Sankham <visarutsankham@gmail.com>`
   (the only author Vercel's git integration has seen; keep it).
2. Push `main` → Vercel builds (~2–3 min). Verify with
   `vercel ls --prod | head -1` → `vercel inspect <url>` shows `● Ready`, then
   curl the changed route on `lpn-foundation-2026.vercel.app`. "Deployed"
   means both of those, not "pushed".
3. Schema changes: migration file committed → Payload runs it on deploy (prod
   uses migrations, never dev push). Confirm with `pnpm payload migrate:status`.
4. Roll back: `vercel rollback <previous-url>` (instant) or revert the commit on
   `main`. Never force-push `main`. DB migrations have no automatic down path —
   write the reverse migration.
5. Never `git push` from a branch to `main` without the checks above; never
   delete branches with unmerged work.

## Help form env (M1 → intake API)
`/[locale]/get-help` carries the help-intake form (`src/components/HelpIntakeForm.tsx`, PRD v1.1 §7.2). It POSTs JSON
to `NEXT_PUBLIC_INTAKE_URL/api/intake/form` (contract: `~/Documents/ChatGPT/LPN/intake/docs/API.md`) and never touches
Payload/Neon. Env (both in `.env.example`, inlined at build time): `NEXT_PUBLIC_INTAKE_URL` (prod
`https://intake.lpnfoundation.org`, local `http://localhost:3100`) and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (default
`1x00000000000000000000AA` = Cloudflare always-pass test key; set the real key on Vercel). Local dev: `node
scripts/mock-intake.mjs` (:3100, always returns `K7Q2M9XD`) — never start the real intake app for website work. On a
10 s timeout or 5xx the form repeats the CMS-backed hotline channels + `MESSENGER_URL` (`src/lib/content.ts`).
Quick Exit (`src/components/QuickExitButton.tsx`) renders on get-help only.

## Languages — en / th / my / km / lo (2026-10-24)
Locales `en`, `th`, `my` (Burmese), `km` (Khmer), `lo` (Lao), default `en`, prefix always (`src/i18n/routing.ts` +
`payload.config.ts`, migration `20261024_120000_migrant_locales`; my/km/lo fall back to English in Payload). Page copy is
`tx(locale, thai, english)` (`src/i18n/tx.ts`; client components `useTx()` from `src/i18n/tx-client.tsx` inside
`<TxProvider>`). **Never add a new `th ? A : B` for text.** On my/km/lo the English value is mapped through
`src/i18n/drafts/<locale>.json` (key = exact English string); next-intl strings in `messages/{my,km,lo}.json`. These are
MACHINE DRAFTS pending native-speaker review: while `src/i18n/review.ts` has a locale `false`, its pages carry noindex + a
bilingual draft notice and stay out of hreflang/sitemap. After any copy change: `pnpm dev` → `python3 scripts/i18n_crawl.py
--locales my,km,lo` → translate `src/i18n/drafts/_missing.txt` (must end empty) → `python3 scripts/export_translations.py`
(regenerates `docs/translations/lpn-website-translations.csv`, the one reviewer sheet). Reviewed cells come back with
`scripts/import_translations.py` (`docs/translations/README.md`). Help-critical copy must never fall back to English:
`python3 scripts/i18n_english_leftovers.py http://localhost:3000/<loc>/get-help`. News posts stay in their original
language (badge + notice on my/km/lo). Noto Sans Myanmar/Khmer/Lao load only under `html:lang(my|km|lo)`. Use Latin digits
(`-u-nu-latn`) for my/km/lo numbers/dates — native digits differ between Node and browser and break hydration.

## Motion (2026-10-24)
Library `motion` (Framer Motion's successor). All primitives live in `src/components/motion.tsx`; `MotionProvider` wraps `<main>`
in `[locale]/layout.tsx` (`reducedMotion="user"`). Rules: motion plays ONCE on scroll-into-view, never on hover, never loops
(DESIGN-GUARDRAILS: "motion should signal change, not ornament"). Primitives: `Reveal` (fade + 12 px rise, `as=` div/li/
article…, `delay` for stagger — already inside `SectionHeading`, `StatBand`, `TeamCard`), `CountUp` (plain integers only;
years like 2560 and text like "7 ใน 10" stay static), `DrawLine` (timeline axis), `HeroIn` (hero text, load-time).
Content must be fully visible in server HTML and without JS: elements are hidden only after hydration and only if they start
below the fold. Check with a scroll-through at 390/1280 × motion/reduced: nothing may stay at opacity < 1.

## Local development DB (2026-10-24)
`.env.local` points `DATABASE_URL` at a local Postgres clone `lpn_website_dev` (prod Neon lines are commented; backup of
the prod env at `~/.hermes/profiles/lpn-website/audit/env.local-prod-backup-20261024`). Pages load in ~1 s instead of
minutes. Content edited locally is NOT live: every change is logged in `~/.hermes/profiles/lpn-website/audit/
pending-prod-content.md` and replayed on prod at ship time (dump affected rows first). Media still lives in Vercel Blob,
so local media uploads create real blob files but only local DB rows. Refresh the clone with pg_dump (pg 17) → pg_restore.

## SEO / AIEO (2026-12-20)
- Every route builds metadata through `buildMetadata` (`src/lib/seo.ts`): canonical, hreflang (reviewed locales + `x-default` → th),
  OG/Twitter. The layout title template adds `· LPN Foundation` — page titles must NOT end in `— LPN` too.
- Posts exist in ONE language: hreflang = own language only (`locales: [post.locale]`), and `/en/post/<thai-slug>` (or the
  reverse) 308s to the real URL. Description = CMS meta/excerpt; under 70 chars → body text; under 40 (Wix "Read more" stubs) → title.
- `/blog?page=n` self-canonical + "— หน้า n"; `/blog?category=` is `noindex, follow`.
- JSON-LD (`src/lib/jsonld.tsx`): layout renders `NGO` + `WebSite`; posts add `NewsArticle` + `BreadcrumbList`. Only facts already
  public on the site — never hotlines, emails, bank data. Validate any change by `JSON.parse` of every block on all sitemap URLs.
- `sitemap.ts` (revalidate 1 h): lastmod from post `updatedAt`, x-default alternates, reviewed locales only (my/km/lo drafts stay out).
- `robots.ts`: `/admin` + `/api/` disallowed, `/api/media/file/` allowed (og:image, image search). AI search AND training agents are
  named and allowed on purpose (owner decision, reversible — the comment in the file says how to block training only).
- `/llms.txt` (`src/app/llms.txt/route.ts`, Markdown, 1 h) is built from the CMS: org summary, key pages th+en, latest posts.
- Canonical host comes from `NEXT_PUBLIC_SERVER_URL`, else `VERCEL_PROJECT_PRODUCTION_URL` (= www.lpnfoundation.org on prod).
- Thai `/th/projects` + `/th/services` showed English titles because `pages_locales.meta_*` was empty for th — a content gap, fixed in
  the CMS (Neon). Thin page meta descriptions are fixed in the CMS too (SEO tab), not in code. Audit trail: `~/.hermes/profiles/
  lpn-website/audit/seo-20261220/` (probe, before-CSVs, SQL).
- Next 16.2.6 returned 500 for non-ASCII post URLs in the wrong locale (unencoded cache-tag header). Fixed by next 16.2.12 — don't pin below it.

## 7. Open items (keep true)

- **DNS cutover to Vercel not done** — `www.lpnfoundation.org` still serves Wix. 2026-10-23: owner
  created Cloudflare zone `lpnfoundation.org` (Free, PENDING; 15 Wix records copied; NS adi/cody.ns.cloudflare.com).
  Wix refuses custom nameservers while the domain is assigned to the Wix site, so the NS change = website
  cutover too (registrar is Network Solutions — NS can also be changed there). Proposed window 25 Oct 02:00–03:00
  Bangkok, conditional on the gate list `docs/PRD-IMPLEMENTATION-STATUS.md` § "Before public-domain cutover".
  Cutover steps: `docs/DEPLOY.md` §5; full owner-paced plan A–D: `docs/CUTOVER-PLAN.md`. Progress log: `../intake/pm/OWNER-SETUP-PROGRESS.md`.
- **One CI SHIPPED** 2026-10-23: PR #3 merged (78b8ffd) — IBM Plex Sans Thai (OFL) replaces DB Helvethaica X, yellow
  `#FFC314`, Phosphor icons. Verified live: `lpn-foundation-2026.vercel.app/th` serves IBMPlexSansThai*.woff2.
  Font-licence risk closed. `design/hig-revamp` was folded into that PR.
- **Help intake form** (M1 of the LPN intake platform): PR #4 `feat/help-intake-form`, rebased on main, open.
  Needs Vercel env `NEXT_PUBLIC_INTAKE_URL` + `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (site key `0x4AAAAAAFiesoYJtBQ3kfRB`,
  public) before merge; posts to the intake API (sev02), never to Payload.
- 13 of 64 Thai posts have no cover image → grey box in the blog grid.
- Donate page bank details: verified by Patima (Messenger, 2026-10-25) and live on prod since 2026-11-16. PromptPay ID + receipt wording still pending from LPN.
  Since 2026-12-20 (go-live readiness) `/donate` renders `DonateBankTransfer` — the verified account for Thai transfers and the
  same account + SWIFT for international wires, exactly as the Wix donate page did. No amounts/QR/checkout and no draft banner.
  `DonationChannelPreview` (amount picker, PromptPay QR placeholder, partner checkout) now lives only on `/donate/preview`;
  bring it back to `/donate` only after LPN gives an official PromptPay ID / giving partner.
  Both read Site → Footer bank fields; the branch is part of `bankName`
  (th `ธนาคารกรุงไทย สาขาจามจุรีสแควร์`, en `Krungthai Bank, Chamchuri Square branch`) and is split on `สาขา` / `, … branch`. Edit in /admin, not in code.
- `/stories`: while no Story has cleared consent + safety review, the section shows LPN's 4 latest published posts
  that have a cover (getPosts) instead of an empty-state sentence. Approved Stories replace them automatically.
- Help form consent text (`messages/*.json` `help.privacy.reviewNote`) still prints "ข้อความฉบับร่าง รอ LPN ตรวจทาน" — remove only
  after LPN signs off the consent wording (sign-off item 4).
- Home-page proof numbers from Wix ("4,986 fishermen", UN-ACT "7 in 10") are deliberately NOT on the new site until LPN
  confirms period/source (PRD-2026 §125, POSITIONING-STRATEGY).
- Post text formatting (2026-11-17): Wix-import blank paragraphs removed from all 89 posts on Neon (1,114 empty
  paragraphs + 31 empty headings; 6 spacing/quote fixes by local Typhoon behind a letters-identical guard).
  Re-run for new imports: `/usr/bin/python3 scripts/clean_post_format.py --db <url> --report r.json --sql r.sql`
  (writes nothing; apply r.sql with psql -1). Post pages are prerendered: a direct DB write needs a prod redeploy
  (`vercel redeploy <prod-url>`) to show; /admin saves revalidate on their own. Neon is PG17: use
  /opt/homebrew/opt/postgresql@17/bin/pg_dump (Homebrew default pg_dump 14 refuses).
- CMS roles live on prod since 2026-11-16 (migration applied to Neon via psql + recorded in payload_migrations; Neon still carries the `dev` batch -1 marker, so `pnpm payload migrate` prompts — use the psql route). Only `admin@lpnfoundation.org` exists (role admin); editor/approver accounts wait for names from LPN.
- SEO/AIEO shipped 2026-12-21 (cd300ee, prod lzzidu1rx): 111/111 sitemap URLs 200 with canonical + valid JSON-LD. Still open:
  owner decision on AI *training* crawlers (allowed now); Google Search Console + Bing Webmaster (owner verifies a TXT record in
  Cloudflare, submits /sitemap.xml); Wikidata item for LPN (LPN creates it); Core Web Vitals not measured yet (PSI quota);
  2 English posts are Wix stubs whose "Read more" link was lost (`rights-violations-of-mig`, `raiding-abusive-workplac`) — LPN to
  restore the article text/link or unpublish.
- UX audit fixes SHIPPED 2026-12-23 (1bad82b, prod o40mazx20; roll back to 1o8xyswvg): hotlines are ordered by page language through `src/lib/help-channels.ts`
  (header, footer, /get-help, /contact, home, post sidebar) — never pick `hotlines[0]` from the CMS directly. Post body images go
  through next/image in `RichText.tsx`; Payload's default converter ships originals (20 MB on /blog via prefetch). The help form's
  topic buttons prepend `[เรื่อง: …]` (Thai, for staff) to the message text; the intake API has no topic field.
  404s render `[locale]/not-found.tsx` via the `[...rest]` catch-all. my/km/lo 404 strings are machine drafts like the rest.
- `PROJECT.md` / `current.md` are stale handoffs; this file supersedes them.

## 8. Traps (learned the hard way)

- **Any standalone script calling `getPayload()` runs a dev schema PUSH when `NODE_ENV !== 'production'`** — against
  whatever `DATABASE_URL` it has. 2026-10-24 the password-reset script with `--prod` pushed my/km/lo enum values onto
  Neon (additive, harmless, but unplanned). Every script that may touch prod must set `NODE_ENV=production` before
  importing the config (see `scripts/reset-admin-password.mts`).

- **`/admin` does not work under `pnpm dev` (webpack)**: 500 `Can't resolve 'worker_threads'` — storage-vercel-blob's client
  upload handler pulls payload's pino logger into the browser bundle; stubbing Node built-ins only moves the error
  (`node:sqlite` next). And `next dev --turbopack` still forks ~1,000 node processes (tried 2026-10-24, killed at 22 %
  free memory). To look at the CMS: use the Vercel preview `/admin` (production data!) or `next build && next start`
  locally (one heavy job). Front-end pages are fine under webpack dev.

- **`next build` / `next start` read `.env.production.local` = the PRODUCTION Neon database**, incl. `PGUSER/PGPASSWORD/PGHOST`
  (the `pg` library uses those even when `DATABASE_URL` is overridden → "role neondb_owner does not exist"). 2026-11-16 a local
  `next start` returned 500 on login only because Neon did not have the new migration yet. To test the real `/admin` locally,
  override ALL of them: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `PGUSER`, `PGPASSWORD=`, `PGHOST=localhost`, `PGDATABASE`,
  `POSTGRES_URL*=` — for the build too, or its prerender reads Neon. Test the local admin with a cookie from `POST /api/users/login`.

- `TRUNCATE media CASCADE` wipes pages, team, globals (FK web). Never.
- **`pnpm dev` is pinned to `next dev --webpack`.** Next 16.2.6 Turbopack runs
  Tailwind's PostCSS in an unbounded pool of `node .next/dev/build/postcss.js`
  child processes: one cold `/th/blog` compile added ~870 processes, hit the
  macOS per-user cap (2666, `spawn EAGAIN`) and froze/rebooted the 16 GB Mac
  four times on 2026-10-22 (vercel/next.js#95108). With webpack the process
  table stays flat (+10) and `/th/blog` is 200 in ~36 s cold. The Turbopack
  `experimental.turbopackPluginRuntimeStrategy: 'workerThreads'` alternative
  segfaults (EXC_BAD_ACCESS in next-swc napi, Node 21 and 22). Don't remove
  `--webpack` until a Next release fixes the pool; `next build` is unaffected.
- Payload dev schema push: `pnpm dev` logs "Pulling schema from database" —
  the postgres adapter's dev `push` diffs against **production Neon**. Never
  run `pnpm dev` with an unmigrated schema change in the working tree.
- Thai slugs: `formatSlug` must allow `\p{L}\p{N}\p{M}`; route params arrive
  percent-encoded → `decodeURIComponent(params.slug)` or Thai posts 404.
- Localized blocks/arrays align by row `id`: copy saved EN ids onto the TH
  payload before the second-locale update or the first locale is wiped
  (`seedBilingualPage` + `copyIds` in `src/seed/seed.ts`).
- `getPosts` must keep its field-level `select` (no Lexical `content` in list
  queries) — removing it made `/th/blog` 10–20× slower.
- Turbopack dev sometimes misses an in-place file edit; append a newline to
  the file (or `touch` won't do) to wake the watcher.
- `.card`/`.glass-*`/`.tactile-*` class NAMES are load-bearing across ~50 call
  sites; restyle them in `styles.css`, don't rename.
- Design rules that gate every UI change: `docs/DESIGN-GUARDRAILS.md` (brand +
  Signal 39), `docs/design-audit.md` (HIG) and the consolidated LPN One CI
  (`~/Documents/ChatGPT/LPN/brand/BRAND.md`). Yellow `#FFC314` (pressed
  `#e6ac00`) is the one accent: primary action, selection, focus. Never yellow
  text on white. Type floor 13 px, body 17 px, font weights ≤ 700 (Plex ships
  400–700), controls ≥ 44 px, no hover motion, glass only in the sticky header.
- Motion hydration: never branch the FIRST render on `useReducedMotion()` (server can't know it → "tree hydrated but some
  attributes didn't match", only for reduced-motion users). Render identically on server/client, start the animation in
  `useEffect` after mount (see `HeroIn`). Count-up must skip years, or it counts "2560" up from 0.
- `create-payload-app` needs a TTY; corepack pnpm is broken here (use the
  global pnpm). pnpm's native-build allowlist lives in `pnpm-workspace.yaml`.
- Hermes browser tool fails when Chrome holds the real profile; use the
  Playwright snippet pattern in `scripts/` / the HIG scripts for screenshots.
