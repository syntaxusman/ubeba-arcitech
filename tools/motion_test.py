"""Motion test: scroll the homepage story with a throttled CPU and measure frames.

    python tools/motion_test.py [--rate 4]

Phone: 390x844, touch, CPU slowed 4x (roughly a mid-range Android). Laptop: 1440x900 with Lenis.
Writes shots/motion-<n>.png frames and prints frame-time stats.
"""
import argparse
import statistics
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser()
ap.add_argument("--rate", type=float, default=4)
a = ap.parse_args()
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)

srv = subprocess.Popen(["node", str(ROOT / "tools" / "serve.mjs"), "8791"], stdout=subprocess.DEVNULL)
time.sleep(0.8)

RECORD = """() => { window.__f = []; let last = performance.now();
  const tick = (t) => { window.__f.push(t - last); last = t; if (window.__rec) requestAnimationFrame(tick); };
  window.__rec = true; requestAnimationFrame(tick); }"""


def stats(frames, label):
    f = [x for x in frames[2:] if x > 0]
    if not f:
        print(label, "no frames"); return
    f.sort()
    p95 = f[int(len(f) * 0.95) - 1]
    slow = sum(1 for x in f if x > 33.4) / len(f) * 100
    fps = 1000 / statistics.mean(f)
    print(f"{label}: {len(f)} frames, average {fps:.0f} fps, median {statistics.median(f):.1f} ms, p95 {p95:.1f} ms, frames over 33 ms: {slow:.1f}%")


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # phone
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg)
        pg.goto("http://127.0.0.1:8791/index.html")
        pg.wait_for_timeout(1200)
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": a.rate})
        top = pg.evaluate("document.querySelector('.story').getBoundingClientRect().top + scrollY")
        dist = pg.evaluate("innerHeight * 2.6")
        # frames for the reviewer: before, during and after each scene
        for i, prog in enumerate([0, 0.2, 0.42, 0.55, 0.68, 0.82, 1.0]):
            pg.evaluate(f"scrollTo(0, {top + dist * prog})")
            pg.wait_for_timeout(900)
            pg.screenshot(path=str(OUT / f"motion-{i}.png"))
        pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(600)
        # normal reading speed: scroll the whole story in about 5 s, in 16 ms steps
        pg.evaluate(RECORD)
        steps = 300
        end = top + dist + 900
        for s in range(steps):
            pg.evaluate(f"scrollTo(0, {end * (s + 1) / steps})")
            pg.wait_for_timeout(16)
        pg.evaluate("window.__rec = false")
        stats(pg.evaluate("window.__f"), f"Phone 390px, CPU {a.rate:g}x slower, steady scroll")
        # fast fling past the whole thing
        pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(500)
        pg.evaluate(RECORD)
        for s in range(40):
            pg.evaluate(f"scrollTo(0, {end * (s + 1) / 40})")
            pg.wait_for_timeout(16)
        pg.wait_for_timeout(400)
        pg.evaluate("window.__rec = false")
        stats(pg.evaluate("window.__f"), f"Phone 390px, CPU {a.rate:g}x slower, fast fling")
        ctx.close()
        # laptop with Lenis and the wheel
        ctx = b.new_context(viewport={"width": 1440, "height": 900})
        pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg)
        pg.goto("http://127.0.0.1:8791/index.html")
        pg.wait_for_timeout(1200)
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": 2})
        lenis = pg.evaluate("!!window.ubebaScroll")
        pg.mouse.move(700, 450)
        pg.evaluate(RECORD)
        for s in range(90):
            pg.mouse.wheel(0, 90)
            pg.wait_for_timeout(30)
        pg.wait_for_timeout(800)
        pg.evaluate("window.__rec = false")
        stats(pg.evaluate("window.__f"), f"Laptop 1440px, CPU 2x slower, wheel, Lenis={'on' if lenis else 'off'}")
        print("scrolled to", pg.evaluate("Math.round(scrollY)"), "px")
        b.close()
finally:
    srv.terminate()
