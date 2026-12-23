# Ubeba demo — working notes for Claude

Source of truth: `docs/PRD.md`. Progress: `docs/PROGRESS.md`. Choices made without the client: `docs/DECISIONS.md`.
If the PRD and an instruction disagree, ask; do not guess.

## Run

Stage 1–2 (static prototype, no WordPress yet):

```sh
cd prototype && python -m http.server 8080      # open http://localhost:8080
python tools/shoot.py                           # screenshots at 390 and 1440 into prototype/shots/
```

From stage 3 (WordPress via wp-env; needs Docker Desktop running and Node 20+):

```sh
npm install
npx wp-env start            # http://localhost:8888  (admin / password)
npm run seed                # repeatable sample data (added in stage 3)
npx wp-env stop
```

## Machine

Windows 11, Docker 29, Node 24, Python 3.13 with Playwright. No local PHP or Composer: run PHP and WP-CLI
inside wp-env (`npx wp-env run cli wp ...`).

## Conventions

- Theme `ubeba` is a custom block theme. All colours, type and spacing live in `theme.json`; nothing hard-coded elsewhere.
- Business logic lives in plugins: `ubeba-trade` (accounts, tiers, calculator), `ubeba-recipes` (recipe type, scaling).
- No page builder, starter theme or CSS framework. Plugins beyond WooCommerce and a PDF invoice plugin need a stated reason.
- Heading font is one token (`--font-display`). Fredoka now; VAG Rounded Next later.
- Prices: one server-side function. Round once, on the line total. The browser never sets a price.
- Motion: GSAP + ScrollTrigger, Lenis on desktop only. Transform/opacity only. Every animated section has a reduced-motion version.
  Shop must work if motion code fails to load.
- PHP: WordPress coding standards, escape all output, sanitise all input, nonces + capability checks.
- After every visual change: screenshot at 390 and 1440 and look at it.

## Fixed limits

- WordPress only. Password-protected, noindex staging. No live payments.
- Never touch the live site, Wix account or domain (reading public pages is fine).
- Never deploy, buy, or create accounts. Ask first when staging is needed.
- No secrets or real customer data in git. Sample people use `example.com`.
- Never draw, generate or imitate the Ubeba pack or label. Missing photo = brand-colour block labelled with the photo it needs.
- No health claims, no "organic", no invented farm details, family names, reviews, press or certifications.
- Fail list (PRD "What handcrafted means here"): no fade-up-everything, no card lift on hover, no identical shadowed cards,
  no purple gradients/glass/blobs, no small-caps eyebrow labels, no one-word colour highlight in headings, no emoji/stock icons, no filler copy.
