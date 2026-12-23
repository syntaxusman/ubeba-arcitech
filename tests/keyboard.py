"""Keyboard-only pass: Tab through pages, record every stop and whether focus is visible.
    python tests/keyboard.py"""
import subprocess, sys, time
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
srv = subprocess.Popen(["node", "tools/serve.mjs", "8796"], stdout=subprocess.DEVNULL); time.sleep(0.8)
JS = """() => { const e = document.activeElement; const s = getComputedStyle(e); const r = e.getBoundingClientRect();
  const label = (e.getAttribute('aria-label') || e.innerText || e.value || e.name || e.id || e.tagName).trim().slice(0, 28).replace(/\\n/g, ' ');
  const visible = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || /focus/.test(e.closest('.pack,.pack-opt,.seg label')?.matches(':has(:focus-visible)') ? 'focus' : '');
  return [e.tagName, label, visible, Math.round(r.width) > 0]; }"""
bad = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce"); pg = ctx.new_page()
        pg.goto("http://127.0.0.1:8796/account.html"); pg.fill("#li-email", "cafe@example.com"); pg.fill("#li-pass", "demo-trade"); pg.click(".login button[type=submit]"); pg.wait_for_url("**/wholesale.html")
        for path, tabs in (("shop.html", 22), ("wholesale.html", 22), ("recipe.html?r=ube-latte", 20)):
            pg.goto(f"http://127.0.0.1:8796/{path}"); pg.wait_for_timeout(300)
            stops = []
            for _ in range(tabs):
                pg.keyboard.press("Tab")
                t, label, vis, shown = pg.evaluate(JS)
                stops.append(f"{label}{'' if vis else ' [NO RING]'}")
                bad += 0 if vis else 1
            print(f"{path}: " + " > ".join(stops))
        # keyboard purchase: choose 300g with arrows, add with Enter, cart opens with focus inside
        pg.goto("http://127.0.0.1:8796/shop.html"); pg.focus('input[value="100g"]'); pg.keyboard.press("ArrowRight"); pg.keyboard.press("ArrowRight")
        pg.focus("[data-add]"); pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
        inside = pg.evaluate("!!document.activeElement.closest('#cart')")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(350)
        print("Keyboard buy 300g:", pg.evaluate("document.querySelector('#cart .cart-name')?.textContent"), "| focus moved into cart:", inside, "| Escape closes:", pg.is_hidden("#cart"))
        b.close()
finally:
    srv.terminate()
print("stops without a visible ring:", bad)
