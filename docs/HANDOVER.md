# Handover notes

## What is in the demo, and what is pretend

| Part | In the demo | In the full build |
| --- | --- | --- |
| Product, packs, stock | `data.js` + session storage; one stock count in 100g pouches | WooCommerce product with three variations sharing one stock count |
| Prices | `pricing.js`, whole pence, rounded once on the line total | Same rule in one PHP function in the `ubeba-trade` plugin; the browser never sets a price |
| Cart, checkout, orders | Session storage; checkout takes no money | WooCommerce cart and checkout; payment provider added at launch |
| Trade accounts | Application form, waiting screen, approve/decline in the owner view | `ubeba-trade` plugin: account role, approval screen, emails |
| Trade tiers | Edited in the owner view; **also visible in public JS** | Stored as a WordPress option, used only on the server; prices sent only to approved accounts |
| Recipes, scaling | `data.js`, `recipe-data.js` | `ubeba-recipes` plugin: recipe post type, ingredient fields, same scaling rules |
| Owner view | `admin.html`, a stand-in | WordPress shop manager screens |
| Emails | Listed in the owner view's Emails tab | Sent by WooCommerce and the plugin |
| Invoice | Print page; the browser saves the PDF | PDF invoice plugin attaches it to the order |

The front end (markup, CSS tokens, drawings, motion) carries into the block theme `ubeba` unchanged in look.

## Dependencies

Runtime (shipped to visitors):

| Package | Version | Licence | Cost | Why |
| --- | --- | --- | --- | --- |
| GSAP + ScrollTrigger | 3.15.1 | GSAP standard licence (no charge, commercial use allowed) | Free | Pinned, scroll-scrubbed farm-to-powder story |
| Lenis | 1.3.32 | MIT | Free | Smooth wheel scrolling on desktop only |
| Fredoka (headings) | variable woff2 | SIL Open Font Licence 1.1 | Free | Stand-in for VAG Rounded Next until a web licence is bought |
| Nunito Sans (body) | variable woff2 | SIL Open Font Licence 1.1 | Free | Body text |

Development only (not shipped): axe-core 4.14.1 (MPL 2.0), Playwright for Python (Apache 2.0), Lighthouse 12 (Apache 2.0, run with `npx`).

Full build, planned: WordPress and WooCommerce (GPL, free) and one PDF invoice plugin (free core version is enough for the PRD).
No other plugins are planned. The two Ubeba plugins are written for this project.

Client to decide: the VAG Rounded Next web licence (cost not checked; it is one token, `--font-display`, to swap).

## Staging (not done: ask first)

The brief says not to deploy or create accounts without asking. When a host is agreed:

1. `npm run build`. The whole site is the `site/` folder: static files, no server code.
2. Upload `site/` to the agreed host. Any static host works, or a folder on the WordPress staging server.
3. Turn on password protection at the host (HTTP basic auth or the host's "password protect" switch). Share the password
   outside git.
4. Add the response header `X-Robots-Tag: noindex, nofollow` for every path. Every page also carries
   `<meta name="robots" content="noindex, nofollow">`.
5. Make `404.html` the not-found page. Its links already use root paths.
6. Check: a fresh browser asks for the password, and `curl -I` on any page shows the `X-Robots-Tag` header.

## Known limits of the front-end demo

- Data lasts only for the open tab (session storage). A new tab starts from the sample data.
- Trade tiers can be read in the public `pricing.js`. Only a server can hide them.
- Not tested on real phones, Safari or Firefox. See `docs/ACCEPTANCE.md`.
- Photos are labelled placeholder blocks. The pack is never drawn.

## Open questions for the client

1. Trade pricing: published £60 and £55 per kg, or new tiers per 100g pouch? The sample tiers make 9 trade pouches dearer
   than three 300g retail packs, so the real tiers need fixing either way (`DECISIONS.md` #7).
2. Logo as a vector file, original pack photos, and which current images are AI-made.
3. Family story, names and photos to use, and customer posts with permission.
4. Sizes: only 100g, 200g and 300g? Was 250g ever sold?
5. VAG Rounded Next web licence.
6. Trade prices with or without VAT, minimum order, and VAT details for invoices.
7. Storage and delivery copy on the product page (drafted from the PRD, marked for approval).
8. Recipe filters: add a fourth, "Breakfast", for the bowls and pancakes (PRD suggestion)? The demo has Drinks, Bakes, Desserts.
