# Decisions made without the client

Each entry: what, why, how to undo. Items marked **client** need her sign-off before launch.

1. **Local setup: wp-env.** Docker and Node are installed; PHP and Composer are not. wp-env needs only Docker + Node.
2. **Heading font: Fredoka (OFL), self-hosted**, behind one token `--font-display`. Swap for VAG Rounded Next once licensed. **client**
3. **Trade prices: PRD sample tiers**, labelled "Sample pricing" on screen. Her published rates (£60/kg, £55/kg from 15kg, £50 trial kilo) are far lower. **client**
4. **Missing photos:** brand-colour blocks labelled with the photo needed. No pack is drawn or generated.
5. **Brand references.** No `assets/` folder was supplied. The logo, pack and existing photos were viewed on the public live site
   for reference only; none are copied into the build. The line style (thin even stroke, short hatch marks, a whole ube with
   fanned slices) is taken from the logo/pack drawing.
6. **Copy:** drafted from PRD facts only and marked `data-approval="client"` in markup. Headline is the PRD draft. **client**
7. **PRD self-conflict — trade dearer than retail.** With the sample tiers, 9 trade units (£116.91) cost more than three 300g packs (£110.97),
   which breaks the PRD's own rule. Default: keep the sample tiers (as instructed) and have the calculator say when retail packs are cheaper.
   Real tiers must fix it. **client**
8. **PRD path.** The brief expected `docs/PRD.md`; it was at the repo root and has been moved there.
9. **Front end only, session-based (user's instruction).** No WordPress yet; all state lives in the tab's sessionStorage.
   The owner view (`admin.html`) stands in for the WooCommerce screens. Decision 1 (wp-env) applies to the later build.
10. **Known limit: trade tiers are readable in public JS.** A front end cannot hide them. Rendered pages show no trade price
    to visitors, customers or applicants; the server build closes the gap. **client** should know before any public demo.
11. **Form errors clear while typing, show on blur only once a field was invalid.** Showing new errors on blur moved the
    layout under the pointer and swallowed the submit click.
12. **Owner view links open in the same tab.** sessionStorage is per tab, so a new tab would show the old prices.
13. **Story and map copy** uses only PRD facts and the live site's "mainly sourced from Bohol and Antique". No farm or family
    details. **client**
14. **Logo and photos now come from the client's live site** (user's instruction, 23 Dec 2026; replaces decision 4 for these
    images). Taken from the public Wix image host: logo, hero (pouch with latte), the three pack photos, and the latte, cupcake,
    bowl and pancake recipe photos. Resized to WebP in `src/assets/img/`. Not used: the brownie photo (Wix stock library, licensed for Wix sites
    only), and the customer posts (no permission on record). Marbled cookies and brownies keep labelled placeholders.
    Update: the user confirmed the client made the AI photos herself, so they are used without a "Concept image" label.
15. **Customer posts section left out** until each person gives permission. Four empty "Credit: @handle" boxes read as a template.
16. **Story stage uses CSS sticky, not GSAP pinning.** JS pinning switched the section to fixed position and back, which jumped
    about 70px and scored 1.6 to 2.0 layout shift while scrolling. Sticky scores 0 and never jumps (`tests/scroll.py`).
17. **Header keeps one height.** It used to shrink its padding on scroll, which moved the whole page up by 28px mid-scroll.
    Now only the logo scales down.
18. **Invoice company details are a marked placeholder** ("to confirm"). The earlier "Ubeba Limited, Edinburgh" had no source.
19. **AI photos used as the client's own** (user's instruction, 23 Dec 2026). The "Why Ubeba" photo (pouch over a map with
    Bohol and Antique) leads the wholesale page and is the third shop photo; the back-of-pouch photo is the second shop photo.
    No "Concept image" label, because the client made and approved them.
20. **Story redrawn as three clear processes** (user feedback: the motion after the first scene made no sense).
    Farms: one drawn plant in section, the vine grows up a stake, the stem reaches below the soil, the ube swells underground.
    Powder: three labelled steps, harvested, sliced and dried, milled, each appearing in order.
    Kitchen: the latte photo with a drawn spoon tipping in.
21. **Wider layout** (user feedback): content width 1472px, side margins 16px on phones up to 48px on desktop.
22. **Clean addresses** (user request): `/shop` not `/shop.html`; `.html` addresses redirect with 301. WordPress gives
    the same shape later through permalinks.
23. **Portrait pack photo in a wide tile**: shown whole (contain) over a blurred copy of itself, so the pouch is never cut.
24. **No staggered tiles**: the offset recipe tiles read as a layout fault; tiles now align on one baseline.
25. **Container for staging**: Node serves the static build; password via `BASIC_AUTH`, noindex header on every response.
    Building and testing the image locally only; deploying waits for the owner's go-ahead.
