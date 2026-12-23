"""Scroll a page one viewport at a time with motion ON and screenshot each step, like a visitor sees it.
    python tools/walkshots.py index.html --width 1440 --step 0.8"""
import argparse, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument("page"); ap.add_argument("--width", type=int, default=1440)
ap.add_argument("--height", type=int, default=0); ap.add_argument("--step", type=float, default=0.8); ap.add_argument("--max", type=int, default=40)
a = ap.parse_args()
h = a.height or (844 if a.width < 700 else 900)
out = Path("shots/walk"); out.mkdir(parents=True, exist_ok=True)
for f in out.glob(f"{a.page.split('.')[0]}-{a.width}-*.png"): f.unlink()
srv = subprocess.Popen(["node", "tools/serve.mjs", "8793"], stdout=subprocess.DEVNULL); time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": a.width, "height": h}, device_scale_factor=1,
            is_mobile=a.width < 700, has_touch=a.width < 700)
        pg = ctx.new_page(); pg.goto(f"http://127.0.0.1:8793/{a.page}"); pg.wait_for_timeout(1500)
        total = pg.evaluate("document.documentElement.scrollHeight"); y = 0; i = 0
        while i < a.max:
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.mouse.wheel(0, 1); pg.wait_for_timeout(700)
            pg.screenshot(path=str(out / f"{a.page.split('.')[0]}-{a.width}-{i:02d}.png")); i += 1
            total = pg.evaluate("document.documentElement.scrollHeight")
            if y + h >= total: break
            y += int(h * a.step)
        print(f"{i} shots, page height {total}")
        b.close()
finally: srv.terminate()
