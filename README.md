# Ubeba demo website

A working front-end demo of the new Ubeba shop: homepage with the scroll story, product page, cart and checkout,
wholesale (trade accounts and the price calculator), recipes with serving scaling, customer account, and an
owner view that stands in for the WordPress shop manager screens.

**There is no backend yet.** Everything you do (cart, orders, stock, trade approvals, price edits) is kept in the
browser tab's session storage. Close the tab or press **Reset demo** in the footer and it starts fresh.
No payment is taken. No email is sent: emails appear in the owner view's **Emails** tab instead.

## Run it

Needs Node 20 or later and Python 3.

```sh
npm install
npm start            # builds src/ into site/ and serves it at http://localhost:8080
```

`npm run build` only builds. `npm run serve` only serves the last build. The server sends `noindex` and no-cache headers.

## Demo accounts

All invented; every email uses `example.com`. The login page has buttons that fill these in.

| Email | Password | What it shows |
| --- | --- | --- |
| cafe@example.com | demo-trade | Approved trade buyer (Little Fern Café): calculator, trade prices in cart |
| bakery@example.com | demo-pending | Trade applicant still waiting (Rise & Crumb Bakery): no prices shown |
| home@example.com | demo-home | Ordinary customer with past orders |

Owner view: footer link **Owner view**, or `/admin.html`. It needs no login in the demo.

## Pages

| Page | File |
| --- | --- |
| Homepage | `index.html` |
| Product (100g, 200g, 300g; `?pack=200g` links straight to a pack) | `shop.html` |
| Checkout, order confirmation | `checkout.html`, `order.html` |
| Account and login | `account.html` |
| Wholesale: application, waiting screen, calculator | `wholesale.html` |
| Recipes list and recipe | `recipes.html`, `recipe.html?r=ube-latte` |
| Owner view, PDF invoice | `admin.html`, `invoice.html?id=1042` |

## Tests

```sh
npm test                       # pricing rules (node:test)
pip install playwright && python -m playwright install chromium
python tests/e2e.py            # 50 end-to-end checks against the PRD acceptance list
python tests/a11y.py           # axe-core on 17 views at 390 px and 1440 px
python tests/keyboard.py       # keyboard-only pass, focus ring on every stop
python tests/walkthrough.py    # the owner video script, step by step
python tests/scroll.py         # wheel through the homepage: no jumps, no layout shift
python tools/motion_test.py    # frame timing with CPU throttling
python tools/shoot.py          # screenshots at 390 and 1440 into shots/
```

Results and proof are in [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md).

## How it is built

- `src/pages/` page markup, `src/partials/` shared header, footer, cart and the drawing sprite.
- `src/assets/css/tokens.css` holds every colour, type size and space. The heading font is one token, `--font-display`.
- `src/assets/js/pricing.js` is the only place prices are worked out: whole pence, rounded once on the line total.
- `src/assets/js/store.js` is the session "database". In the full build this becomes WooCommerce plus two small plugins.
- `src/assets/img/` holds the logo and photos from the client's current site, as WebP.
- `tools/build.py` assembles the pages into `site/`. `tools/draw.py` generates the line drawings (seeded, so repeatable).
- Motion: GSAP and ScrollTrigger on the homepage story, Lenis smooth scroll on desktop mouse and trackpad only.
  Motion loads last and only without reduced motion. If it fails to load the page still works.

More: [docs/HANDOVER.md](docs/HANDOVER.md) (dependencies, licences, staging steps, what the backend build needs),
[docs/WALKTHROUGH.md](docs/WALKTHROUGH.md) (owner video script), [docs/DECISIONS.md](docs/DECISIONS.md) (choices made without the client).
