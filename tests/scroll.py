"""Scroll glitch check: wheel through the homepage with motion on, record scrollY every frame.
Flags: scroll going backwards while scrolling down, single-frame leaps, layout shift, page height changing mid-scroll.
    python tests/scroll.py"""
import subprocess, sys, time
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
srv = subprocess.Popen(["node", "tools/serve.mjs", "8791"], stdout=subprocess.DEVNULL); time.sleep(0.8)
REC = """() => { window.__ys = []; window.__cls = 0; window.__h = new Set();
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: false });
  const f = () => { window.__ys.push(scrollY); window.__h.add(document.documentElement.scrollHeight); requestAnimationFrame(f); }; f(); }"""
bad = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp, mobile in (("desktop 1440 (Lenis)", {"width": 1440, "height": 900}, False), ("phone 390", {"width": 390, "height": 844}, True)):
            ctx = b.new_context(viewport=vp, is_mobile=mobile, has_touch=mobile); pg = ctx.new_page()
            pg.goto("http://127.0.0.1:8791/index.html"); pg.wait_for_timeout(1500)
            pg.mouse.move(vp["width"] / 2, vp["height"] / 2)
            pg.evaluate(REC)
            end = pg.evaluate("document.documentElement.scrollHeight - innerHeight")
            for _ in range(400):
                pg.mouse.wheel(0, 90); pg.wait_for_timeout(16)
                if pg.evaluate("scrollY") >= end - 2: break
            pg.wait_for_timeout(800)
            ys = pg.evaluate("window.__ys"); cls = pg.evaluate("window.__cls"); hs = pg.evaluate("[...window.__h]")
            back = [(i, ys[i - 1], ys[i]) for i in range(1, len(ys)) if ys[i] < ys[i - 1] - 1]
            leaps = [(i, ys[i] - ys[i - 1]) for i in range(1, len(ys)) if ys[i] - ys[i - 1] > vp["height"] * 0.9]
            reached = ys[-1] >= end - 4
            ok = not back and not leaps and cls < 0.01 and len(hs) == 1 and reached
            bad += 0 if ok else 1
            print(f"{'PASS' if ok else 'FAIL'} {name}: {len(ys)} frames, end {ys[-1]:.0f}/{end}, backwards {len(back)}, leaps {len(leaps)}, layout shift {cls:.4f}, page heights {hs}")
            if back[:3]: print("   backwards at", back[:3])
            # anchor: header "Our story" link lands on the story
            if not mobile:
                pg.goto("http://127.0.0.1:8791/index.html"); pg.wait_for_timeout(1500)
                pg.click('.nav a[href="index.html#story"]'); pg.wait_for_timeout(1800)
                top = pg.evaluate("Math.round(document.querySelector('#story').getBoundingClientRect().top)")
                ok2 = abs(top) <= 100; bad += 0 if ok2 else 1
                print(f"{'PASS' if ok2 else 'FAIL'} 'Our story' link lands on the story (top {top}px)")
            ctx.close()
        b.close()
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
