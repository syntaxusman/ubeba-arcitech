"""End-to-end checks for the demo, mapped to the PRD acceptance list.

    python tools/build.py && python tests/e2e.py

Starts tools/serve.mjs on a free port, drives Chromium with Playwright, prints PASS/FAIL per check
and writes tests/e2e-report.json. Exit code 1 if anything fails.
"""
import json
import re
import socket
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")
results = []


def check(name, ok, proof="", known=False):
    results.append({"check": name, "pass": bool(ok), "proof": proof, "known_limit": known and not ok})
    print(("PASS " if ok else "KNOWN " if known else "FAIL ") + name + (f"  [{proof}]" if proof else ""))


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


port = free_port()
srv = subprocess.Popen(["node", str(ROOT / "tools" / "serve.mjs"), str(port)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(0.8)
BASE = f"http://127.0.0.1:{port}"
STATE = "JSON.parse(sessionStorage.getItem('ubeba-demo-v1'))"
TRADE_MARKERS = ["11.69", "11.04", "10.39", "116.91", "276.04", "519.60", "10%", "15%", "20%", "Sample pricing"]


def errors_on(page):
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    return errs


try:
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ---------- product page --------------------------------------------------
        ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        pg = ctx.new_page(); errs = errors_on(pg)
        pg.goto(f"{BASE}/shop")
        expect = {"100g": ("£12.99", "1 x 100g pouch", "£12.99 per 100g"), "200g": ("£24.99", "2 x 100g pouches", "£12.50 per 100g"), "300g": ("£36.99", "3 x 100g pouches", "£12.33 per 100g")}
        ok, proof = True, []
        for pk, (price, contents, per) in list(expect.items())[1:] + list(expect.items())[:1]:
            pg.check(f'input[name="pack"][value="{pk}"]')
            got = (pg.get_attribute("[data-price]", "data-value"), pg.inner_text("[data-contents]"), pg.inner_text("[data-per]"))
            proof.append(f"{pk}: {got[0]}, {got[1]}, {got[2]}")
            ok &= got == (price, contents, per) and (f"pack={pk}" in pg.url or pk == "100g")
        check("All three packs show the right price, contents and price per 100g; each has its own link", ok, "; ".join(proof))
        pg.goto(f"{BASE}/shop?pack=300g")
        check("Shared link opens its pack", pg.is_checked('input[value="300g"]'), "shop?pack=300g opens 300g")
        pg.goto(f"{BASE}/shop")
        check("Page opens with 100g selected", pg.is_checked('input[value="100g"]'))

        # 300g order removes three pouches
        stock0 = pg.evaluate(f"({STATE} || {{stockPouches: 14}}).stockPouches")
        pg.check('input[value="300g"]'); pg.click("[data-add]")
        pg.wait_for_selector("#cart.is-open")
        drawer = pg.inner_text("#cart")
        check("Add to cart opens side cart with pack, quantity and subtotal", "Ube powder, 300g" in drawer and "£36.99" in drawer and pg.input_value("#cart .qty input") == "1", drawer.replace("\n", " | ")[:120])
        pg.goto(f"{BASE}/checkout")
        pg.fill("#co-name", "Test Person"); pg.fill("#co-email", "test@example.com"); pg.fill("#co-address", "1 Sample Street, Leeds"); pg.fill("#co-postcode", "LS1 1AA")
        pg.click("[data-place]"); pg.wait_for_url(re.compile(r"order\?id=\d+"))
        st = pg.evaluate(STATE)
        check("A 300g order removes three pouches from stock", st["stockPouches"] == stock0 - 3, f"stock {stock0} -> {st['stockPouches']}")
        oid = st["orders"][0]["id"]
        pg.goto(f"{BASE}/admin#orders/{oid}")
        pg.once("dialog", lambda d: d.accept())
        pg.click("[data-refund]")
        st = pg.evaluate(STATE)
        check("A refund returns three pouches", st["stockPouches"] == stock0, f"stock back to {st['stockPouches']}")

        # cart blocks orders that need more pouches than remain
        pg.goto(f"{BASE}/admin#products"); pg.fill("#stock", "2"); pg.click("[data-prod] button[type=submit]")
        pg.goto(f"{BASE}/shop?pack=300g")
        blocked = pg.is_disabled("[data-add]")
        msg = pg.inner_text("[data-stock]")
        check("With two pouches left the 300g pack cannot be added", blocked and "Not enough" in msg, msg)
        pg.check('input[value="100g"]'); pg.fill("#qty", "3"); pg.dispatch_event("#qty", "change")
        check("Quantity stops at available stock", pg.input_value("#qty") == "2" and "only have 2" in pg.inner_text("#qty-error"), pg.inner_text("#qty-error"))
        pg.goto(f"{BASE}/admin#products"); pg.fill("#stock", "0"); pg.click("[data-prod] button[type=submit]")
        pg.goto(f"{BASE}/shop")
        check("Zero stock shows out of stock and disables buying", pg.is_disabled("[data-add]") and "Out of stock" in pg.inner_text("[data-stock]"))
        pg.goto(f"{BASE}/admin#products"); pg.fill("#stock", "14"); pg.click("[data-prod] button[type=submit]")
        # owner price change reaches the site
        pg.fill('[name="price-100g"]', "13.49"); pg.click("[data-prod] button[type=submit]")
        pg.goto(f"{BASE}/shop")
        check("Owner price change shows on the product page", pg.get_attribute("[data-price]", "data-value") == "£13.49")
        pg.goto(f"{BASE}/admin#products"); pg.fill('[name="price-100g"]', "12.99"); pg.click("[data-prod] button[type=submit]")
        check("No console errors on shop, checkout, order, admin", not errs, "; ".join(errs)[:200])
        ctx.close()

        # ---------- trade price privacy ----------------------------------------------------
        for who, login in (("logged-out visitor", None), ("ordinary customer", ("home@example.com", "demo-home")), ("waiting applicant", ("bakery@example.com", "demo-pending"))):
            ctx = b.new_context(reduced_motion="reduce"); pg = ctx.new_page()
            if login:
                pg.goto(f"{BASE}/account"); pg.fill("#li-email", login[0]); pg.fill("#li-pass", login[1]); pg.click(".login button[type=submit]"); pg.wait_for_timeout(300)
            leaks = []
            for path in ("index", "shop", "wholesale", "account", "checkout", "recipes"):
                pg.goto(f"{BASE}/{path}"); pg.wait_for_timeout(150)
                dom = re.sub(r"<style[^>]*>.*?</style>", "", pg.content(), flags=re.S)  # CSS percentages are not prices
                leaks += [f"{path}:{m}" for m in TRADE_MARKERS if m in dom and not (m == "Sample pricing" and False)]
            check(f"No trade price in the rendered page for a {who}", not leaks, ", ".join(leaks) or "searched DOM of 6 pages for 11.69, 11.04, 10.39, 116.91, 276.04, 519.60, tier %")
            ctx.close()
        # what the frontend-only demo cannot hide: tiers ship in a public JS file
        js = (ROOT / "site" / "assets" / "js" / "pricing.js").read_text(encoding="utf-8")
        check("Trade tiers absent from public files (needs the server build)", "discount: 10" not in js, "pricing.js ships SAMPLE_TIERS to every visitor; fixed in the WordPress build where tiers stay on the server", known=True)

        # ---------- trade calculator, cart and order agree --------------------------------
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce"); pg = ctx.new_page(); errs = errors_on(pg)
        pg.goto(f"{BASE}/account"); pg.fill("#li-email", "cafe@example.com"); pg.fill("#li-pass", "demo-trade"); pg.click(".login button[type=submit]")
        pg.wait_for_url(re.compile("wholesale"))
        totals = {1: ("£12.99", "£12.99", "0%", "£0.00"), 10: ("£116.91", "£11.69", "10%", "£12.99"), 25: ("£276.04", "£11.04", "15%", "£48.71"), 50: ("£519.60", "£10.39", "20%", "£129.90")}
        for units, (total, unit, disc, saving) in totals.items():
            pg.fill("#units", str(units)); pg.dispatch_event("#units", "input")
            calc = (pg.get_attribute('[data-o="total"]', "data-value"), pg.inner_text('[data-o="unit"]'), pg.inner_text('[data-o="discount"]'), pg.inner_text('[data-o="saving"]'))
            pg.click("[data-add]"); pg.wait_for_selector("#cart.is-open")
            cart = pg.inner_text("#cart [data-subtotal]")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            pg.goto(f"{BASE}/checkout")
            pg.fill("#co-address", "2 Trade Road, Edinburgh"); pg.fill("#co-postcode", "EH1 1AA"); pg.click("[data-place]")
            pg.wait_for_url(re.compile(r"order"))
            order_total = pg.inner_text(".sum-total strong")
            check(f"{units} units: calculator, cart and order all show {total}", calc == (total, unit, disc, saving) and cart == total and order_total == total, f"calc {calc}, cart {cart}, order {order_total}")
            pg.goto(f"{BASE}/admin#products"); pg.fill("#stock", "200"); pg.click("[data-prod] button[type=submit]")
            pg.goto(f"{BASE}/wholesale")
        for raw, frag in (("24", "25 units cost £276.04"), ("48", "50 units cost £519.60"), ("49", "50 units cost £519.60")):
            pg.fill("#units", raw); pg.dispatch_event("#units", "input")
            s = pg.inner_text("[data-suggest]") if pg.is_visible("[data-suggest]") else ""
            check(f"At {raw} units the cheaper next tier is suggested", frag in s, s)
        bad_ok = True
        for raw in ("0", "-2", "2.5", "abc", ""):
            pg.fill("#units", raw); pg.dispatch_event("#units", "input")
            bad_ok &= bool(pg.inner_text("#units-err")) and pg.is_disabled("[data-add]")
        check("Bad calculator entries are explained beside the field and cannot be added", bad_ok, pg.inner_text("#units-err") or "")
        pg.fill("#units", "9"); pg.dispatch_event("#units", "input")
        check("Calculator flags when retail packs are cheaper (sample tiers)", pg.is_visible("[data-retail]"), pg.inner_text("[data-retail]")[:80])

        # tier change in admin reaches calculator without code
        pg.goto(f"{BASE}/admin#tiers")
        pg.fill('[data-i="1"][data-k="discount"]', "12"); pg.dispatch_event('[data-i="1"][data-k="discount"]', "input")
        pg.click("[data-save]")
        pg.goto(f"{BASE}/wholesale"); pg.fill("#units", "10"); pg.dispatch_event("#units", "input")
        got = pg.get_attribute('[data-o="total"]', "data-value")
        check("A tier change in the owner view reaches the calculator", got == "£114.31", f"10 units at 12% = {got}")
        pg.goto(f"{BASE}/admin#tiers"); pg.fill('[data-i="1"][data-k="max"]', "30"); pg.dispatch_event('[data-i="1"][data-k="max"]', "input")
        probs = pg.inner_text("[data-problems]")
        check("Tier editor warns about overlaps and blocks saving", "Overlap: 25 to 30" in probs and pg.is_disabled("[data-save]"), probs.replace("\n", " ")[:120])
        check("No console errors in trade flow", not errs, "; ".join(errs)[:200])
        ctx.close()

        # ---------- application and approval ----------------------------------------------------
        ctx = b.new_context(reduced_motion="reduce"); pg = ctx.new_page()
        pg.goto(f"{BASE}/wholesale")
        pg.click(".apply button[type=submit]")
        check("Empty application shows field errors", pg.inner_text('[data-err="business"]') != "")
        for k, v in {"business": "Test Café", "contact": "Ali Test", "email": "new@example.com", "phone": "07700 900999", "address": "9 Example Street, York"}.items():
            pg.fill(f"#ap-{k}", v)
        pg.select_option("#ap-type", "Café"); pg.select_option("#ap-volume", "10 to 24 units")
        pg.click(".apply button[type=submit]")
        pg.wait_for_timeout(200)
        ws_text = pg.inner_text("[data-ws]")
        check("Application shows on-screen confirmation, no prices", "application is in" in ws_text and "£" not in ws_text, ws_text.replace("\n", " ")[:160] + " | errors: " + str(pg.evaluate("[...document.querySelectorAll('.field-error')].map(e=>e.textContent).filter(Boolean)")))
        pg.goto(f"{BASE}/admin#trade")
        pg.click('[data-approve="A-1003"]')
        pg.goto(f"{BASE}/wholesale")
        check("Approved applicant sees the calculator", pg.is_visible("[data-calc]"))
        st = pg.evaluate(STATE)
        check("Approval queues the applicant's email", any("trade account is ready" in m["subject"] for m in st["outbox"]))
        pg.goto(f"{BASE}/admin#orders/1042"); pg.click("text=Create PDF invoice")
        ctx.close()

        # ---------- recipes ---------------------------------------------------------------------------
        ctx = b.new_context(reduced_motion="reduce"); pg = ctx.new_page(); errs = errors_on(pg)
        pg.goto(f"{BASE}/recipe?r=ube-latte")
        pg.click('[data-serves="1"]')
        ing = pg.inner_text("[data-ing]")
        check("Doubled latte shows sensible amounts", "2 cups" in ing and "2 to 4 tsp" in ing, ing.replace("\n", " | ")[:140])
        for _ in range(2): pg.click('[data-serves="1"]')
        ing4 = pg.inner_text("[data-ing]")
        check("Four servings converts to tablespoons", "1½ to 2½ tbsp" in ing4 and "4 cups" in ing4, ing4.replace("\n", " | ")[:100])
        check("Recipe has search engine data", pg.evaluate("JSON.parse(document.querySelector('script[type=\"application/ld+json\"]').textContent)['@type']") == "Recipe")
        pg.check(".steps li:first-child input")
        check("Steps can be ticked off", pg.is_checked(".steps li:first-child input"))
        counts = {}
        for f in ("", "drinks", "bakes", "desserts"):
            pg.goto(f"{BASE}/recipes" + (f"?filter={f}" if f else ""))
            counts[f or "all"] = pg.inner_text("[data-count]")
        check("Filters show counts and keep the filter in the address", counts == {"all": "6 recipes", "drinks": "2 recipes in Drinks", "bakes": "4 recipes in Bakes", "desserts": "2 recipes in Desserts"}, str(counts))
        pg.click('[data-filter="desserts"]')
        check("Filter changes without a page reload", "filter=desserts" in pg.url and pg.evaluate("performance.getEntriesByType('navigation').length") == 1)
        # owner edits an ingredient
        pg.goto(f"{BASE}/admin#recipes")
        pg.fill('[data-n="0"][data-k="item"]', "oat milk, or any milk you like"); pg.dispatch_event('[data-n="0"][data-k="item"]', "input")
        pg.click("[data-rform] button[type=submit]")
        pg.goto(f"{BASE}/recipe?r=ube-latte")
        check("Owner's ingredient edit shows on the recipe", "oat milk, or any milk you like" in pg.inner_text("[data-ing]"))
        check("No console errors on recipe pages", not errs, "; ".join(errs)[:200])
        ctx.close()

        # ---------- motion, reduced motion, failure ----------------------------------------
        ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); pg = ctx.new_page()
        pg.goto(f"{BASE}/"); pg.wait_for_timeout(400)
        loaded = pg.evaluate("!!window.gsap")
        vis = pg.evaluate("[...document.querySelectorAll('.scene')].every(s => getComputedStyle(s).visibility === 'visible' && getComputedStyle(s).opacity === '1')")
        check("Reduced motion: no motion code loads and all three story scenes show", not loaded and vis)
        ctx.close()
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page(); errs = errors_on(pg)
        pg.route("**/vendor/**", lambda r: r.abort())
        pg.goto(f"{BASE}/"); pg.wait_for_timeout(500)
        pg.click("[data-quick-add] [data-add]")
        pg.wait_for_selector("#cart.is-open")
        check("With motion scripts blocked, the homepage still adds to cart", "Ube powder, 100g" in pg.inner_text("#cart"))
        ctx.close()
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
        pg.goto(f"{BASE}/"); pg.wait_for_timeout(800)
        check("Motion loads when allowed (GSAP + pinned story)", pg.evaluate("!!window.gsap && document.querySelector('.story').classList.contains('is-motion')"))
        check("No smooth-scroll library on phones", not pg.evaluate("!!window.Lenis"))
        fold = pg.evaluate("(() => { const h = document.querySelector('.hero h1').getBoundingClientRect(); const btn = document.querySelector('.hero .btn').getBoundingClientRect(); return [h.top >= 0, btn.bottom <= innerHeight, Math.round(btn.bottom)]; })()")
        check("Headline and Shop button visible without scrolling at 390 x 844", fold[0] and fold[1], f"button bottom at {fold[2]}px")
        ctx.close()

        # ---------- 404, headers, keyboard ------------------------------------------------------
        ctx = b.new_context(reduced_motion="reduce"); pg = ctx.new_page()
        r = pg.goto(f"{BASE}/no/such/page")
        check("Unknown address returns a styled 404", r.status == 404 and "sliced off" in pg.inner_text("h1") and pg.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(255, 251, 244)")
        r = pg.goto(f"{BASE}/")
        check("Pages ask search engines not to index", r.headers.get("x-robots-tag") == "noindex, nofollow" and pg.locator('meta[name="robots"]').get_attribute("content") == "noindex, nofollow")
        # clean URLs: no .html in links, old .html addresses redirect
        r = pg.goto(f"{BASE}/shop.html?pack=200g")
        check("Old .html address redirects to the clean URL", pg.url.endswith("/shop?pack=200g") and r.status == 200, pg.url)
        pg.goto(f"{BASE}/")
        hrefs = pg.eval_on_selector_all("a[href]", "els => els.map(e => e.getAttribute('href'))")
        check("No internal link ends in .html", not [h for h in hrefs if ".html" in h], f"{len(hrefs)} links on the homepage")
        r2 = pg.goto(f"{BASE}/recipes/deep/nope"); pg.wait_for_timeout(300)
        check("Nested unknown address still gets a styled 404", r2.status == 404 and pg.evaluate("getComputedStyle(document.querySelector('.site-header')).position") == "sticky", "assets load from root paths")
        pg.keyboard.press("Tab")
        check("First Tab reaches the skip link", pg.evaluate("document.activeElement.className") == "skip")
        small = pg.evaluate("""[...document.querySelectorAll('a, button, input, select, summary, [tabindex]')].filter(e => {
            const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
            return r.width && r.height && s.visibility !== 'hidden' && !e.closest('[hidden]') && !e.closest('.sr-only') && e.className !== 'skip' && (r.height < 44 || r.width < 24) && !(e.closest('p') && e.tagName === 'A');
        }).map(e => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))""")
        check("Homepage controls are at least 44px tall (inline text links excepted)", not small, "; ".join(small[:6]))
        ctx.close()

        # ---------- mobile menu, focus trap --------------------------------------------------------
        ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); pg = ctx.new_page()
        pg.goto(f"{BASE}/shop"); pg.click(".menu-btn")
        opened = pg.is_visible("#menu") and pg.evaluate("document.activeElement.closest('#menu, .site-header') !== null")
        pg.keyboard.press("Escape")
        check("Phone menu opens full screen, takes focus, closes with Escape", opened and not pg.is_visible("#menu"))
        pg.evaluate("window.scrollTo(0, 1400)"); pg.wait_for_timeout(300)
        check("Phone sticky buy bar appears once the main button scrolls away", pg.is_visible("[data-sticky]"))
        ctx.close()
        b.close()
finally:
    srv.terminate()

(ROOT / "tests" / "e2e-report.json").write_text(json.dumps(results, indent=1), encoding="utf-8")
failed = [r for r in results if not r["pass"] and not r["known_limit"]]
known = [r for r in results if r["known_limit"]]
print(f"\n{len(results) - len(failed) - len(known)} passed, {len(failed)} failed, {len(known)} known limit")
sys.exit(1 if failed else 0)
