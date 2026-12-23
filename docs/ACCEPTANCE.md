# Acceptance: front-end demo

Measured 23 Dec 2026 on the build in `site/`, served by `tools/serve.mjs`. Every "pass" below comes from a check
that was run, with the command that runs it. Raw results: `tests/e2e-report.json`, `tests/a11y-report.json`.

Scope: this is the **front-end, session-based demo** (no WordPress backend yet). Items that need a server or a
staging host are marked **Not yet**, with what is needed.

## PRD acceptance checks

| Check | Result | Proof |
| --- | --- | --- |
| A first-time visitor can say what Ubeba sells and where its ube comes from after two screens | Pass (review) | The first screen already answers both: the hero says the business makes ube powder from "ube grown by local farmers in the Philippines", with price and add-to-cart above the fold at 390×844 (e2e). The second screen starts the farm-to-powder story; the map after it names Bohol and Antique. Judged from the copy and screenshots, not a user test. |
| All three packs show the right price, contents and price per 100g | Pass | e2e: 100g £12.99, 1 × 100g pouch, £12.99 per 100g · 200g £24.99, 2 pouches, £12.50 · 300g £36.99, 3 pouches, £12.33. Each pack has its own link (`shop.html?pack=300g`). |
| All four calculator test totals match in the calculator, cart and order | Pass | e2e at 1, 10, 25 and 50 units: £12.99, £116.91, £276.04, £519.60, the same in the calculator, cart and order. Unit tests: `npm test` (8 pass). |
| A logged-out visitor and a waiting applicant cannot find a trade price anywhere, including the page source | **Partly** | Pass for the rendered pages: e2e searched six pages for each trade figure and tier percentage as a logged-out visitor, a customer and a waiting applicant, and found none. **Known limit:** the sample tiers ship in the public file `assets/js/pricing.js`, because a front end alone cannot keep a secret. The WordPress build keeps tiers on the server and sends trade prices only to approved accounts. |
| A tier change in the admin reaches the calculator without code | Pass | e2e: tier edit in the owner view changes the calculator (10 units became £114.31). Overlapping tiers are refused with a message. |
| A 300g order removes three pouches from stock | Pass | e2e: stock 14 → 11 after a 300g order; refund returns it to 14. The cart blocks 300g when only 2 pouches are left. |
| A recipe doubled from its base servings shows sensible amounts | Pass | e2e: latte ×2 shows "2 cups" milk and "2 to 4 tsp" powder; 4 servings shows "1½ to 2½ tbsp". |
| With reduced motion on, every section still makes sense | Pass | e2e: with reduced motion no GSAP loads and the story shows as still, readable steps. Screenshots in `shots/` are taken with reduced motion by default. With motion scripts blocked, the homepage still adds to cart. |
| The staging site asks for a password and is hidden from search engines | **Not yet** | Not deployed (the brief says ask first). Local server and every page already send `noindex` (header and meta, checked by e2e). Steps for a password-protected staging host: `docs/HANDOVER.md`. |
| No item from the handcrafted fail list appears on any page | Pass (review) | Source scan: no drop shadows (inset outlines only), no hover lift, no glass or blur, no purple gradients (the only gradients are tile-notch masks and the slider fill), no small caps or uppercase labels, no emoji or stock icons. Screens reviewed at 390, 768 and 1440. |

## Speed and access

| Check | Target | Result | Proof |
| --- | --- | --- | --- |
| LCP, mobile | ≤ 2.5 s | Pass (at the limit on home) | Lighthouse 12 mobile, simulated throttling, after the real photos went in: home 2.5 s, shop 2.2 s, recipes 2.2 s. Performance 96 / 98 / 98. |
| INP | ≤ 200 ms | **Not measured** | INP needs real use. Lab stand-in: total blocking time 130 ms home, 110 ms shop, 70 ms recipes. |
| CLS | ≤ 0.1 | Pass | Lighthouse 0 on load. While scrolling the whole homepage with motion on: 0.0000 at 1440 and 390 (`python tests/scroll.py`). |
| Hero image, mobile | ≤ 200 KB | Pass | Real pack photo, WebP: 33 KB at 640 px (phones), 49 KB at 847 px. |
| Theme and motion code, homepage | ≤ 150 KB compressed | Pass | 95.1 KB gzipped (HTML with inline CSS and SVG 37.0, own JS 12.9, GSAP + ScrollTrigger 45.3). Desktop adds Lenis 6.8 KB = 101.9 KB. Fonts not counted. |
| Accessibility | WCAG 2.2 AA | Pass (automated) | axe-core 4.14.1: 0 violations on 17 views at 390 and 1440 (`python tests/a11y.py`). Lighthouse accessibility 100 on all five pages. A screen reader pass by a person has not been done. |
| Tap targets | ≥ 44 × 44 px | Pass | e2e measures every homepage control (inline text links excepted). |
| Every task works by keyboard, with a visible focus outline | Pass | `python tests/keyboard.py`: every Tab stop on shop, wholesale (trade) and recipe has a visible ring. A 300g pack was chosen with the arrow keys, added with Enter; focus moved into the cart; Escape closed it. The phone menu closes with Escape (e2e). |
| Price and calculator changes are announced | Pass | Live region reads "300g pack, 3 x 100g pouches, £36.99, £12.33 per 100g…" on the shop and "11 units: £128.60 total, 10% off, £11.69 per unit. Sample pricing." in the calculator. |
| Scrolling is never locked or taken over | Pass | `tests/scroll.py`: no backwards steps, no jumps, page height constant while scrolling. The story stage is CSS sticky and scrubbed by the scroll position; it never moves the page by itself. Lenis runs only on desktop with a fine pointer (e2e: none on phones). The page stops scrolling only while the cart or menu is open. |

Lighthouse best practices: 100 on home and shop. SEO scores 60 because the pages are set to `noindex`, as required.

## Owner tasks (PRD admin walkthrough)

`python tests/walkthrough.py` runs `docs/WALKTHROUGH.md` in one tab: 9 of 9 pass.
Covered: price and stock change shown on the shop; order #1042 detail; invoice with Save as PDF; trade approval with email;
recipe ingredient and photo edit shown on the recipe, and scaling uses the edited amount.

## Motion

`python tools/motion_test.py`, headless Chromium with CPU throttling:
phone (390 px, 4× slower CPU) steady scroll 59 fps, 0 % of frames over 33 ms; fast fling 56 fps, 1.9 % over 33 ms.
Laptop with Lenis (2× slower CPU): 60 fps.

## Not done, and why

- **Real devices.** The PRD asks for a mid-range Android phone, an iPhone and a laptop. All checks ran in headless Chromium
  with phone sizes and CPU throttling. Safari and Firefox were not tested.
- **Staging password.** Needs a host. Not deployed, as instructed.
- **Payments, real emails, PDF files.** None in a front-end demo: checkout takes no money, emails show in the owner view,
  and the invoice is a print page (the browser makes the PDF).
- **Trade prices in public code.** See above. Fixed by the WordPress build.
- **Data lasts one tab.** Session storage: a new tab or window starts fresh. The owner view's links open in the same tab for that reason.
