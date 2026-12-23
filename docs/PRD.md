# Ubeba website PRD

Dec 23, 2026 · @Grewal

## Goals and scope

Ubeba gets a WordPress and WooCommerce demo that wins the client’s approval for a full move off Wix. It must look like the work of a design studio, sell one product simply, and show the owner she can run it herself.

**The demo succeeds when the client can:**

- Recognise her brand and her family’s story in the first two screens.
- Pick a pack, see the price change and add it to the cart on her phone.
- Log in as a trade buyer and price an order without asking anyone.
- Watch the walkthrough and believe she could run the shop alone.

| Area | Demo (now) | Full build (after approval) |
| --- | --- | --- |
| Homepage | Complete, with all motion and illustration | Client-approved copy and photography |
| Product | One listing, three packs, cart | Live payments, shipping, tax, order emails |
| Wholesale | Application form, sample login, calculator with sample tiers | Real rates, trade checkout, payment terms |
| Recipes | Filterable grid and one full recipe | All six existing recipe posts, plus an easy way to add more |
| Admin | 3 to 5 minute recorded walkthrough | Live training session and written guide |
| Data | Sample orders and sample customers only | Customers, orders, invoices and stock moved from Wix |
| Other pages | Listed in the footer plan, not designed | Gift card, FAQ, privacy, cookies, shipping, terms, accessibility |

**Build order:** homepage, product page, wholesale calculator, recipes, admin walkthrough. If time runs short, cut from the end of that list.

**Fixed limits**

- WordPress only: no separate front end and no second shop platform.
- The demo sits on a password-protected staging site hidden from search engines.
- The live site and domain are not touched.
- The demo takes no live payments.

## Audience

Four groups use the site. The home cook comes first, because the homepage and product page are built for them. These groups are inferred from the brief and the current site, so check them with the client.

| Who | What they want | What the site gives them |
| --- | --- | --- |
| Home cook or latte maker, usually on a phone | To know what ube is, what to make, and what it costs | Story, recipes, one clear product with three packs |
| Filipino family in the UK | A brand that treats the food with respect | Real place names, real family story, no souvenir imagery |
| Café, bakery or dessert bar | A price for their quantity, quickly | Trade application, calculator, prices after approval |
| The owner | To change prices, stock, orders and recipes without a developer | Plain-language admin screens and full administrator access |

## Design direction

**One idea carries the site: the cut ube.** Ubeba’s pack already shows a fine-line drawing of a yam being sliced. That drawing becomes the whole visual system. The slices form the bento tiles, mark the map, act as the pack selector and turn into powder in the story.

This is the one bold element. Everything around it stays quiet.

### Colour

The first four colours were sampled from [the live site](https://www.ubeba.co.uk/) on 23 December 2026. Mango is the proposed warm accent.

| Name | Hex | Use | Contrast |
| --- | --- | --- | --- |
| Ube | #460C61 | Headings, body text, main buttons | 13.7:1 on cream |
| Ube skin | #2E0740 | Footer and the darkest story scene | 16.7:1 with cream text |
| Lilac | #E2BDFF | Slices, illustration fills, selected states | 8.7:1 under Ube text |
| Cream | #FFFBF4 | Page background, already on her site | Base |
| Mango | #FFB22E | Main call to action on purple, map pins, savings | 7.8:1 with Ube text, 1.7:1 on cream |

Mango is never used for text on cream, because it cannot be read there. A pale lilac, #F6EBFF, is already on the site and stays as the second background.

### Type

- **Headings: VAG Rounded Next, heavy.** It is on her current site and matches the rounded wordmark. Budget for a web font licence, because Wix’s use of it does not carry over. If she declines, test Fredoka as the free option.
- **Body: Nunito Sans.** Also on her current site, free to use, and easy to read at 17 to 18 px.
- Headings are large and tightly spaced, in sentence case. Body lines stay under 70 characters.

### Layout and bento grid

- 12 columns on desktop, 4 on mobile, with the design drawn at 390 px first.
- Bento appears in two places only: “Ways to enjoy” and the recipe grid.
- Tile size follows importance. The latte tile is the largest because it is the simplest first use.
- Tiles differ in kind: a photo, a line drawing, a flat colour and a working pack picker. No row of matching cards.
- On mobile the tiles stack in order of importance, with one pair side by side to keep the rhythm.

### Illustration

- Extend the pack’s line style: one line weight, hand-drawn, with flat lilac fills.
- Subjects: whole and cut ube, vine and heart-shaped leaves, the two islands, a whisk, a pan, a glass.
- Avoid flags, jeepneys, palm-beach sunsets and generic tropical patterns.
- Commission or draw the set by hand as SVG. AI images are for lifestyle photography only.

### Motion

Motion explains the product or answers a tap. Parallax appears in three places: hero, story and map.

| Where | What moves | With reduced motion on |
| --- | --- | --- |
| Whole site, desktop | Light smooth scrolling. Phones keep their own native scroll. | Off |
| Hero | Pack, leaves and slices drift at three speeds, up to 60 px | Still composition |
| Story | An ube is sliced, dries, becomes powder, then lands in a cup as you scroll | Three still pictures with the same text |
| Map | Islands settle into place and the two pins drop | Pins already placed |
| Bento tiles | One reaction per tile, such as the latte swirling on hover or tap | Colour change only |
| Product | The price rolls to its new value in 250 ms | Instant change |
| Page change | Product and recipe images carry over to the next page where the browser supports it | Normal page load |

### What handcrafted means here

Any of these fails design review:

- Every section fading up on scroll, or every card lifting on hover.
- Identical rounded cards with the same soft shadow.
- Purple gradients, glass blur or glowing blobs used as decoration.
- Small capital-letter labels above each heading, or one word in a heading picked out in another colour.
- Stock icon sets, emoji, or filler copy such as “Elevate your everyday”.
- An unedited theme, page-builder template or default WooCommerce screen.

Each page also needs a mobile design, hover, focus, loading, empty and error states, and a 404 page in the same style.

### Awwwards target

Awwwards [scores](https://awwwards.com/about-evaluation) design 40%, usability 30%, creativity 20% and content 10%. An Honorable Mention needs a jury score of 6.5 or more. The jury decides, so an award is a target and not a promise.

- Before the client sees the demo, two designers outside the project score it on those four criteria. Anything under 8 is reworked.
- Submit the launched site. The password-protected demo is not public.

## Homepage

The page runs as one journey from the farm to the kitchen, and the shop is never more than one tap away.

Desktop wireframe, top to bottom:

```text
+--------------------------------------------------+
| Headline and family line   |   Real pack photo   |  Hero: parallax at three speeds
| [ Shop ube ]               |                     |
+--------------------------------------------------+
|     Farms      |     Powder     |  Your kitchen  |  Story: sliced, dried, stirred on scroll
+--------------------------------------------------+
|       Illustrated map       |  Bohol and Antique |  Map: pins drop, tap to read
+--------------------------------------------------+
|                         |         Bakes          |  Ways to enjoy (bento)
|         Lattes          +------------+-----------+
|      (largest tile)     | Smoothies  |Pick a pack|  Pack tile adds to the cart
+--------------------------------------------------+
|   Post    |    Post    |    Post    |    Post    |  Customer posts: swipe on phones
+--------------------------------------------------+
|     Lead recipe      |   Recipe   |    Recipe    |  Recipe teaser
+--------------------------------------------------+
|             Apply for a trade account            |  Wholesale: no prices shown
+--------------------------------------------------+
```

| Section | Content | Must do |
| --- | --- | --- |
| Header | Logo, Shop, Our story, Recipes, Wholesale, cart | Shrink on scroll; full-screen menu on phones |
| Hero | Draft headline: “Ube, the way we grew up with it.” Pack photo and “Shop ube” | Headline and button visible without scrolling on a 390 px phone |
| Story | Three scenes: Philippines farms, powder, your kitchen | Work as plain text and pictures without motion; can be scrolled past quickly |
| Map | Hand-drawn Philippines with Bohol and Antique marked | Say “mainly sourced”, as she does; list both places as text too |
| Ways to enjoy | Lattes, bakes, smoothies and a pack picker | Add a pack to the cart without leaving the page |
| Customer posts | Real posts, used with permission | Load as images, not slow social media embeds |
| Recipe teaser | One lead recipe and two more | Link to the full grid |
| Wholesale | One line for cafés and bakeries, one button | Lead to the trade application |
| Footer | Contact, social links and all policy pages | Keep gift card, FAQ and policies reachable in the full build |

The story uses what she already says publicly: a small, family-run Filipino business in the UK, with ube grown by local farmers. Final wording needs her approval.

## Product page

The three current listings become one product, “Ube powder”, with three packs. The customer picks a pack by tapping one, two or three pouches.

| Pack | Contents | Price | Price per 100g | Saving against singles |
| --- | --- | --- | --- | --- |
| 100g | 1 pouch | £12.99 | £12.99 | None |
| 200g | 2 x 100g pouches | £24.99 | £12.50 | £0.99 |
| 300g | 3 x 100g pouches | £36.99 | £12.33 | £1.98 |

**Requirements**

- Changing the pack updates price, contents, price per 100g, image and stock message together, without a page reload.
- The page opens with 100g selected. Each pack has its own shareable link.
- The quantity control multiplies the total and stops at available stock.
- Adding to cart opens a side cart showing the pack, quantity and subtotal. The button says “Add to cart”, then “Added”.
- On phones, the price and button stay fixed at the bottom once the main button scrolls away.
- Below the buy area: how to use it, ingredients, storage, delivery and three recipes. Use only facts from the pack or the client.
- Checkout runs in test mode and creates a sample order for the walkthrough.

**Stock.** All packs draw from one count of 100g pouches. Selling a 300g pack removes three pouches, and a refund returns three. WooCommerce removes one per pack by default, so this needs a [stock multiplier](https://wordpress.org/plugins/variation-stock-inventory/) or a small custom rule. The cart must also block a 300g order when only two pouches remain.

**Other weights.** Do not add 250g. The live 200g and 300g listings have “3x-250g” and “250g” in their web addresses, so ask the client whether that size ever existed.

## Wholesale

Approved trade buyers see a calculator that prices any number of 100g units and adds them to the cart. Everyone else sees the trade offer and an application form.

**The sample tiers do not match her published rates.** Her [wholesale page](https://www.ubeba.co.uk/contact-8) lists £60 per kg, £55 per kg from 15kg, and a one-off £50 trial kilo. That is £6.00 per 100g or less. The sample tiers never go below £10.39 per 100g, or £103.92 per kg. Tell her this before the demo, or the calculator will look like a price rise.

### Trade account steps

1. The buyer applies with business name, contact, email, phone, address, business type, expected monthly volume and VAT number if they have one.
2. They see confirmation on screen and by email. No prices are shown.
3. The owner gets an email and opens the application in the admin.
4. She approves or declines with one button, and can add a note.
5. An approved buyer gets an email with a link to set a password, then sees trade prices.

The demo includes one sample account already approved and one waiting, so the walkthrough can show the approval.

### Calculator

The buyer enters units by typing, stepping or dragging. The result shows unit price, discount, saving and total, with “Sample pricing” beside the total. A line of filling pouches shows how close the next tier is.

| Units (100g) | Discount | Test quantity | Unit price shown | Saving | Expected total |
| --- | --- | --- | --- | --- | --- |
| 1 to 9 | 0% | 1 | £12.99 | £0.00 | £12.99 |
| 10 to 24 | 10% | 10 | £11.69 | £12.99 | £116.91 |
| 25 to 49 | 15% | 25 | £11.04 | £48.71 | £276.04 |
| 50 or more | 20% | 50 | £10.39 | £129.90 | £519.60 |

**Pricing rules**

- Work out the total from the full price, apply the discount, then round once. Multiplying the rounded £11.04 by 25 gives £276.00, which is wrong.
- The calculator, cart and order must always show the same total. The server sets the price, never the browser.
- Suggest the next tier when it costs less. With these tiers, 24 units cost £280.58 but 25 cost £276.04. The same happens at 48 and 49 units.
- Never charge trade more than retail. Nine trade units cost £116.91, but three 300g packs cost £110.97. Real tiers must fix this.
- Accept whole numbers from 1 up. Explain a bad entry beside the field.

**Privacy of prices.** Trade prices must not appear in the page source, search results, public data feeds or cached pages for anyone who is not approved.

**Tier editor.** The owner can add, change and remove tiers, set the base price, and switch between 100g units and kilos. It warns about gaps and overlaps, and shows sample totals before saving.

## Recipes

Her six existing recipe posts fill the grid, and one becomes the full template. Build the **ube latte** first: it has the shortest method and leads straight to the product.

| Existing post | Filter |
| --- | --- |
| [Ube latte](https://www.ubeba.co.uk/post/delicious-ube-latte-recipes-for-dairy-and-non-dairy-lovers) | Drinks |
| [Marbled cookies](https://www.ubeba.co.uk/post/delicious-ube-marbled-cookies) | Bakes |
| [Cupcakes with ube frosting](https://www.ubeba.co.uk/post/delicious-ube-cupcakes-with-ube-frosting) | Bakes, Desserts |
| [Brownies](https://www.ubeba.co.uk/post/delicious-ube-brownies-recipe-using-ube-powder-for-a-unique-twist) | Bakes, Desserts |
| [Smoothie, açaí and yogurt bowls](https://www.ubeba.co.uk/blog) | Drinks |
| [Pancakes](https://www.ubeba.co.uk/post/deliciously-fluffy-ube-pancakes-a-colorful-twist-on-breakfast) | Bakes |

The bowls and pancakes only loosely fit the three filters. Suggest a fourth, “Breakfast”, to the client.

**Grid:** bento layout with one lead recipe. Filters work without a page reload, update the web address and show a count. A recipe can sit under more than one filter.

**Recipe page**

- Image, short introduction, time, servings, ingredients, method, and a “Shop the ube” button.
- The serving adjuster scales every amount and rounds to kitchen measures, such as ½ tsp. Oven temperatures and times do not change.
- Steps can be ticked off, and an option keeps the phone screen awake while cooking.
- Include recipe data for search engines and a clean print layout.

## Admin walkthrough

Record a 3 to 5 minute screen video, spoken in plain language and using the shop manager’s normal view. Show these tasks in order:

1. Change a product’s price and stock, then see it on the site.
2. Open an order and read its details.
3. Create a PDF invoice from that order.
4. Approve a waiting trade account.
5. Edit a recipe’s ingredient and photo.

## WordPress build

Build a custom block theme with no page builder. That gives full control of the design, while the owner edits words and pictures in the normal WordPress editor.

| Part | Choice | Why |
| --- | --- | --- |
| Theme | Custom block theme, with colours, type and spacing set once | No template look, and one place to change the brand |
| Homepage sections | Custom blocks with locked layouts | She can change content without breaking the design |
| Shop | WooCommerce with one variable product | Standard, widely supported, fully hers |
| Trade accounts and tiers | Small custom plugin, separate from the theme | Tiers survive a redesign |
| Recipes | Custom content type with fields for amounts and steps | Makes scaling and filtering reliable |
| Invoices | An established WooCommerce PDF invoice plugin | No reason to build it |
| Motion | GSAP with ScrollTrigger, plus Lenis for desktop smooth scrolling | GSAP is [free for commercial use](https://gsap.com/community/standard-license/), including its former paid plugins |
| Hosting | Managed WordPress hosting in the client’s name, with staging and daily backups | She owns the account from the first day |

**Build rules**

- Load motion code only on pages that use it. The shop must work fully if that code fails to load.
- Pause smooth scrolling inside the cart, menus and pop-ups.
- Never load cart, account or trade pages from a shared cache.
- Keep plugins to the shortest list that works, and record each one’s licence, cost and owner.
- Keep all code in version control and hand it over in full.

## Quality bar

The demo is ready to show when every check below passes on a mid-range Android phone, an iPhone and a laptop.

### Speed and access

| Check | Target |
| --- | --- |
| Main content visible (LCP), mobile | 2.5 seconds or less |
| Response to a tap (INP) | 200 ms or less |
| Layout movement (CLS) | 0.1 or less |
| Hero image, mobile | 200 KB or less |
| Theme and motion code, homepage | 150 KB or less, compressed |
| Accessibility | WCAG 2.2 level AA |
| Tap targets | 44 x 44 px or larger |

- Every task works by keyboard, with a visible focus outline.
- Price and calculator changes are announced to screen readers.
- Scrolling is never locked or taken over.

### Content rules

- **No health claims in the demo.** Only claims on the [GB register](https://www.gov.uk/government/publications/great-britain-nutrition-and-health-claims-nhc-register) may be used in Great Britain. Remove the current lines on fibre, fullness, blood sugar, vitamins, “superfood” and “glow”.
- “High fibre” needs [at least 6 g per 100 g](https://www.legislation.gov.uk/eur/2006/1924/annex), so the client needs a lab or supplier figure to bring it back.
- Do not repeat “organic” from the current web addresses unless she can show certification. Confirm “vegan” and “gluten-free” before using them in copy.
- Do not invent reviews, press mentions, certifications or farm details. Do not reuse the “Featured in” heading without real press.
- Use customer posts only with each person’s permission and credit.
- AI lifestyle images are marked “Concept image” until she approves them. They must not alter or recreate the pack, label or powder colour.

### Acceptance checks

- [ ] A first-time visitor can say what Ubeba sells and where its ube comes from after two screens.
- [ ] All three packs show the right price, contents and price per 100g.
- [ ] All four calculator test totals match in the calculator, cart and order.
- [ ] A logged-out visitor and a waiting applicant cannot find a trade price anywhere, including the page source.
- [ ] A tier change in the admin reaches the calculator without code.
- [ ] A 300g order removes three pouches from stock.
- [ ] A recipe doubled from its base servings shows sensible amounts.
- [ ] With reduced motion on, every section still makes sense.
- [ ] The staging site asks for a password and is hidden from search engines.
- [ ] No item from the handcrafted fail list appears on any page.

## Migration and handover

Migration happens in the full build, with a rehearsal on staging before the real move. The current shop runs on Wix. Ready-made tools move [products, customers, orders and reviews](https://woocommerce.com/products/wix-data-migrator/) into WooCommerce, but their listings do not mention passwords, invoices or gift card balances.

| Data | Plan | Tell the client |
| --- | --- | --- |
| Customers | Import names, emails and addresses. Keep marketing consent as recorded. | Plan for customers to set a new password at first login |
| Orders | Import with original numbers, dates and statuses, with emails switched off | Old orders are for reference and do not affect stock |
| Invoices | Save the original PDFs and attach them to the matching orders | Originals are kept, not recreated |
| Stock | Physical count on launch day, entered as 100g pouches | Do not trust the old separate counts |
| Gift cards | List all unspent balances and reissue or honour them | Unspent balances are money owed to customers |
| Recipes and pages | Move by hand into the new templates | She approves the copy first |
| Web addresses | Redirect every old page, including the three product pages and `/contact-8` | Protects search rankings and shared links |

**Launch steps**

1. Rehearse the import on staging, then check totals and 20 random orders against Wix.
2. The client signs off the rehearsal.
3. Pause ordering on Wix, then import everything new since the rehearsal.
4. Count stock and place one real order with a refund.
5. Switch the domain, then check redirects, email and payments.
6. Keep the Wix site available privately until the client agrees to close it.

**Ownership.** Hosting, domain, WordPress administrator, payment account, plugin licences, fonts, code, illustrations and image files are all in the client’s name at handover. The agency’s access is removed or reduced when she says so.

## Delivery plan

Each stage ends with something to approve. The brief gives no deadline, so dates wait for the team and the client.

1. **Direction.** Homepage hero and one story scene designed for phone and desktop, plus three sample illustrations. *Gate: the look is agreed before any build.*
2. **Motion test.** The slicing scene working on a real phone. *Gate: smooth on a mid-range Android, or it is simplified.*
3. **Homepage.** Built in WordPress with real content.
4. **Product page.** Pack selector, cart and stock rule.
5. **Wholesale.** Form, approval, calculator and tier editor.
6. **Recipes.** Grid and the latte recipe.
7. **Polish and review.** Acceptance checks and outside design scoring. Protect this stage, because it is where the handcrafted feel comes from.
8. **Walkthrough and client demo.**

## Risks

| Risk | Response |
| --- | --- |
| Motion slows the site on phones | Test at stage 2 and keep simpler still versions ready |
| Sample trade prices upset the client | Show her published rates beside them and ask before the demo |
| Weak or low-resolution photos | Ask for originals now and plan a half-day shoot for the full build |
| “Seamless” is taken to mean customers notice nothing | Explain password resets and the short ordering pause in the proposal |
| Illustration takes longer than the build | Draw the hero and story set first, then reuse its parts |

## Questions for the client

The first four affect the demo.

- [ ] Should trade pricing follow the published £60 and £55 per kg, or new tiers per 100g pouch?
- [ ] Can you send the logo as a vector file, the original pack photos, and say which current images are AI-made?
- [ ] What family story, names and photos may we use, and which should stay private?
- [ ] Which customer posts do you have permission to show?
- [ ] Are 100g, 200g and 300g the only sizes? Was 250g ever sold?
- [ ] Will you pay for the VAG Rounded Next web licence?
- [ ] Should trade prices show with or without VAT, and is there a minimum order?
- [ ] Do you want to keep the two chat buttons now on the site?
- [ ] How many customers, orders and unspent gift cards are in Wix?
- [ ] What is the budget, and is there a launch date to hit?
