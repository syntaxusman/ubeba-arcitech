"""Run JS against a built page: python tools/probe.py page width 'js expression' [--motion]"""
import sys, http.server, socketserver, threading, json
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
SITE = Path(__file__).resolve().parent.parent / "site"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
args = [a for a in sys.argv[1:] if not a.startswith("--")]
with socketserver.TCPServer(("127.0.0.1", 0), partial(Q, directory=str(SITE))) as srv:
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": int(args[1]), "height": 844}, reduced_motion="no-preference" if "--motion" in sys.argv else "reduce")
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: print("PAGEERROR", e))
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{args[0]}")
        pg.wait_for_timeout(500)
        for expr in args[2:]:
            print(json.dumps(pg.evaluate(expr), indent=1)[:4000])
        b.close()
    srv.shutdown()
