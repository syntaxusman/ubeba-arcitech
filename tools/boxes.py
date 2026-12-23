"""Print bounding boxes of selectors at a width. python tools/boxes.py 1440 '.junction' ..."""
import sys, http.server, socketserver, threading
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent / "prototype"
h = partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT)); h.log_message = lambda *a, **k: None
with socketserver.TCPServer(("127.0.0.1", 0), h) as srv:
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": int(sys.argv[1]), "height": 900})
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html"); pg.evaluate("document.fonts.ready")
        for sel in sys.argv[2:]:
            for e in pg.query_selector_all(sel):
                bb = e.bounding_box(); print(sel, {k: round(v) for k, v in bb.items()} if bb else None)
        b.close()
    srv.shutdown()
