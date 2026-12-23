"""Runs docs/WALKTHROUGH.md step by step in one tab, the way the owner will.
    python tests/walkthrough.py"""
import subprocess, sys, time, tempfile, os, base64
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
img = os.path.join(tempfile.gettempdir(), "ubeba-walk.png"); open(img, "wb").write(PNG)
srv = subprocess.Popen(["node", "tools/serve.mjs", "8798"], stdout=subprocess.DEVNULL); time.sleep(0.8)
B = "http://127.0.0.1:8798"; fails = 0
def check(name, ok, proof=""):
    global fails; fails += 0 if ok else 1; print(("PASS " if ok else "FAIL ") + name + (f"  ({proof})" if proof else ""))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.on("dialog", lambda d: d.accept())
        pg.goto(B + "/index.html"); pg.click("text=Owner view"); pg.wait_for_url("**/admin.html**")
        # 1 price and stock
        pg.fill('[name="price-200g"]', "23.99"); pg.fill("#stock", "20"); pg.click("text=Save changes")
        pg.click("text=View on site"); pg.wait_for_url("**/shop.html*"); pg.check('input[value="200g"]'); pg.wait_for_timeout(500)
        main = pg.inner_text("main")
        check("1. New 200g price and per-100g price show on the shop", "£23.99" in main and "£12.00 per 100g" in main)
        check("1. New stock count reached the shop", pg.evaluate("JSON.parse(sessionStorage.getItem('ubeba-demo-v1')).stockPouches") == 20)
        pg.go_back(); pg.wait_for_url("**/admin.html**")
        # 2 order
        pg.click('[data-tab="orders"]'); pg.click("text=#1042"); pg.wait_for_timeout(200)
        t = pg.inner_text("#main"); st = pg.inner_text("#main h2 .status")
        check("2. Order #1042 shows customer, items, total and status", "Order #1042" in t and all(k in t for k in ("Customer", "Items", "Total")) and bool(st.strip()), f"status {st}")
        # 3 invoice
        pg.click("text=Create PDF invoice"); pg.wait_for_url("**/invoice.html*")
        check("3. Invoice opens for #1042 with Save as PDF", "1042" in pg.inner_text("body") and pg.is_visible("text=Save as PDF"))
        pg.click("text=Back to order"); pg.wait_for_url("**/admin.html**")
        # 4 trade
        pg.click('[data-tab="trade"]'); check("4. Badge shows one waiting account", pg.inner_text("[data-badge-trade]").strip() == "1")
        pg.click('[data-approve="A-1002"]'); pg.wait_for_timeout(200)
        pg.click('[data-tab="emails"]'); e = pg.inner_text(".outbox li")
        check("4. Approval email queued to the bakery", "bakery@example.com" in e, e.split("\n")[0])
        # 5 recipe
        pg.click('[data-tab="recipes"]')
        pg.select_option('select[aria-label="Ingredient 1 unit"]', "ml"); pg.fill('input[aria-label="Ingredient 1 amount, from"]', "240")
        check("5. Preview updates as you type", pg.inner_text(".ing-row .ing-preview").startswith("240 ml"))
        pg.set_input_files("#rphoto", img); pg.wait_for_timeout(500); pg.click("text=Save recipe")
        pg.click("text=View recipe"); pg.wait_for_url("**/recipe.html*"); pg.wait_for_timeout(300)
        rm = pg.inner_text("main")
        check("5. Recipe shows new photo and new amount", bool(pg.query_selector("img.r-img")) and "240 ml" in rm)
        pg.click("[aria-label=\"More servings\"]"); pg.wait_for_timeout(300)
        check("5. Doubling scales the edited amount", "480 ml" in pg.inner_text("main"))
        b.close()
finally:
    srv.terminate()
print("walkthrough failures:", fails); sys.exit(1 if fails else 0)
