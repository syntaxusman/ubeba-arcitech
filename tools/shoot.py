"""Screenshot the prototype at 390 and 1440 px.

    python tools/shoot.py [tag]

Serves prototype/ on a free port, writes prototype/shots/<width>[-tag].png (full page)
and <width>[-tag]-fold.png (first screen only).
"""
import http.server
import socketserver
import sys
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent / "prototype"
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)
tag = f"-{sys.argv[1]}" if len(sys.argv) > 1 else ""

handler = partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
handler.log_message = lambda *a, **k: None
with socketserver.TCPServer(("127.0.0.1", 0), handler) as srv:
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, scale in ((390, 844, 2), (1440, 900, 1)):
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale)
            pg.goto(f"http://127.0.0.1:{port}/index.html")
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(OUT / f"{w}{tag}-fold.png"))
            pg.screenshot(path=str(OUT / f"{w}{tag}.png"), full_page=True)
            sw = pg.evaluate("document.documentElement.scrollWidth")
            print(f"{w}px: scrollWidth={sw}")
        b.close()
    srv.shutdown()
print("saved to", OUT)
