# Ubeba demo — working notes for Claude

Source of truth: `docs/PRD.md`. Progress: `docs/PROGRESS.md`. Choices made without the client: `docs/DECISIONS.md`.
If the PRD and an instruction disagree, ask; do not guess.

## Run

Current build is a **front-end-only, session-based demo** (user's instruction, 23 Dec 2026). No WordPress yet.

```sh
npm install
npm start                      # builds src/ into site/, serves http://localhost:8080
npm test                       # pricing unit tests
python tests/e2e.py            # PRD acceptance checks (also a11y.py, keyboard.py, walkthrough.py)
python tools/shoot.py          # screenshots at 390 and 1440 into shots/
```

`prototype/` is the stage 1 design artifact; do not edit it. The later WordPress build (wp-env, `ubeba` block theme,
`ubeba-trade` and `ubeba-recipes` plugins) is described in `docs/HANDOVER.md`.

## Machine

Windows 11, Docker 29, Node 24, Python 3.13 with Playwright. No local PHP or Composer: run PHP and WP-CLI
inside wp-env (`npx wp-env run cli wp ...`).

## Conventions

- All colours, type and spacing live in `src/assets/css/tokens.css` (becomes `theme.json` in the block theme); nothing hard-coded elsewhere.
- Business logic lives in plugins: `ubeba-trade` (accounts, tiers, calculator), `ubeba-recipes` (recipe type, scaling).
- No page builder, starter theme or CSS framework. Plugins beyond WooCommerce and a PDF invoice plugin need a stated reason.
- Heading font is one token (`--font-display`). Fredoka now; VAG Rounded Next later.
- Prices: one function (`src/assets/js/pricing.js` now, server-side PHP later). Whole pence, round once, on the line total.
- State: everything in sessionStorage key `ubeba-demo-v1` via `store.js`. Links between pages stay in the same tab.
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
