"""Screenshot built pages in site/ at 390, 768 and 1440 px.

    python tools/shoot.py index shop ... [--tag v1] [--motion] [--widths 390,1440] [--state script.js]

Default emulates reduced motion so full-page shots show every section laid out.
--motion keeps motion on. Writes shots/<page>-<width>[-tag].png
"""
import argparse
import http.server
import socketserver
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)

ap = argparse.ArgumentParser()
ap.add_argument("pages", nargs="+")
ap.add_argument("--tag", default="")
ap.add_argument("--motion", action="store_true")
ap.add_argument("--widths", default="390,1440")
ap.add_argument("--fold", action="store_true", help="first screen only")
ap.add_argument("--js", default="", help="JS to run after load (e.g. log in)")
a = ap.parse_args()

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x):
        pass


handler = partial(Quiet, directory=str(SITE))
with socketserver.TCPServer(("127.0.0.1", 0), handler) as srv:
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w in [int(x) for x in a.widths.split(",")]:
            ctx = b.new_context(viewport={"width": w, "height": 844 if w < 600 else 900},
                                device_scale_factor=2 if w < 600 else 1,
                                reduced_motion="no-preference" if a.motion else "reduce")
            pg = ctx.new_page()
            errors = []
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            for page in a.pages:
                url = page if "." in page.split("?")[0] else page + ".html"
                pg.goto(f"http://127.0.0.1:{port}/{url}")
                if a.js:
                    pg.evaluate(a.js)
                    pg.wait_for_timeout(200)
                pg.evaluate("document.fonts.ready")
                pg.wait_for_timeout(400)
                name = page.replace(".html", "").replace("?", "_").replace("=", "-").replace("&", "_")
                f = OUT / f"{name}-{w}{('-' + a.tag) if a.tag else ''}.png"
                pg.screenshot(path=str(f), full_page=not a.fold)
                sw = pg.evaluate("document.documentElement.scrollWidth")
                print(f"{f.name}: scrollWidth={sw}{' OVERFLOW' if sw > w else ''}")
            for e in errors:
                print("  console:", e)
            ctx.close()
        b.close()
    srv.shutdown()
