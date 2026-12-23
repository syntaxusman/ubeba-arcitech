"""Automated accessibility check (axe-core, WCAG 2.2 A/AA rules) on every page at 390 and 1440.

    python tests/a11y.py
"""
import json, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")
PAGES = ["index.html", "shop.html", "checkout.html", "account.html", "wholesale.html", "recipes.html", "recipe.html?r=ube-latte", "recipe.html?r=brownies", "admin.html#products", "admin.html#orders/1042", "admin.html#trade", "admin.html#tiers", "admin.html#recipes", "invoice.html?id=1042", "order.html?id=1042", "nope"]
srv = subprocess.Popen(["node", str(ROOT / "tools" / "serve.mjs"), "8792"], stdout=subprocess.DEVNULL)
time.sleep(0.8)
total = 0
report = {}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w in (390, 1440):
            ctx = b.new_context(viewport={"width": w, "height": 900}, reduced_motion="reduce")
            pg = ctx.new_page()
            for path in PAGES + ["wholesale.html#trade"]:
                if path == "wholesale.html#trade":  # calculator view for an approved buyer
                    pg.goto("http://127.0.0.1:8792/account.html")
                    pg.fill("#li-email", "cafe@example.com"); pg.fill("#li-pass", "demo-trade"); pg.click(".login button[type=submit]")
                    pg.wait_for_url("**/wholesale.html")
                else:
                    pg.goto(f"http://127.0.0.1:8792/{path}")
                pg.wait_for_timeout(300)
                pg.add_script_tag(content=AXE)
                res = pg.evaluate("axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})")
                v = [{"id": x["id"], "impact": x["impact"], "nodes": [n["target"] for n in x["nodes"]][:4], "help": x["help"]} for x in res["violations"]]
                report[f"{path} @{w}"] = v
                total += len(v)
                print(f"{'OK  ' if not v else 'FAIL'} {path} @{w}" + "".join(f"\n     {x['impact']}: {x['id']} {x['nodes']}" for x in v))
            ctx.close()
        b.close()
finally:
    srv.terminate()
(ROOT / "tests" / "a11y-report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
print(f"\n{total} violations")
sys.exit(1 if total else 0)
