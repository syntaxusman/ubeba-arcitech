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

Owner view: footer link **Owner view**, or `/admin`. It needs no login in the demo.

## Pages

| Page | File |
| --- | --- |
| Homepage | `/` |
| Product (100g, 200g, 300g; `?pack=200g` links straight to a pack) | `/shop` |
| Checkout, order confirmation | `/checkout`, `/order` |
| Account and login | `/account` |
| Wholesale: application, waiting screen, calculator | `/wholesale` |
| Recipes list and recipe | `/recipes`, `/recipe?r=ube-latte` |
| Owner view, PDF invoice | `/admin`, `/invoice?id=1042` |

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

## Addresses

Pages have no `.html` in their address (`/shop`, `/recipes`). The server serves `shop.html` for `/shop`,
and an old `/shop.html` link gets a permanent redirect to `/shop`, query string kept.

## Run in Docker

```sh
docker build -t ubeba-demo .
docker run --rm -p 8080:8080 ubeba-demo                           # local try-out only
docker run --rm -p 8080:8080 -e BASIC_AUTH=demo:choose-one ubeba-demo   # with a password
```

The image listens on `0.0.0.0:8080` inside the container. Settings, all optional:

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `8080` | Port inside the container |
| `HOST` | `0.0.0.0` in the image | Address to listen on |
| `BASIC_AUTH` | not set | `user:password`; when set, every page asks for it |

`/healthz` answers `ok` (no password needed) for health checks. Every response carries
`X-Robots-Tag: noindex, nofollow`.

### Coolify

1. New resource, from the Git repository, build pack **Dockerfile**.
2. **Ports Exposes**: `8080`. Leave **Ports Mappings** empty: Coolify's proxy routes the domain to the
   container over its network, so no host port is opened.
3. Domain: the staging address, with `https://` so Coolify issues a certificate.
4. Environment variable `BASIC_AUTH=user:password` to keep staging behind a password.
5. Health check path `/healthz`, port `8080` (the image also has its own `HEALTHCHECK`).

