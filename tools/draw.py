"""Draw Ubeba's line illustrations as an SVG sprite.

One line weight (set in CSS, non-scaling), hand-drawn feel from seeded jitter,
open strokes that overshoot their start like a pen, flat fills knocked slightly
off-register. Output is injected into prototype/index.html between
<!--ART--> and <!--/ART--> markers.

    python tools/draw.py
"""
import math
import random
import re
from pathlib import Path

R = random.Random(23)
ROOT = Path(__file__).resolve().parent.parent


def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def cr_open(P):
    d = f"M{f(P[0][0])} {f(P[0][1])}"
    n = len(P)
    for i in range(n - 1):
        p0 = P[i - 1] if i > 0 else P[i]
        p1, p2 = P[i], P[i + 1]
        p3 = P[i + 2] if i + 2 < n else P[i + 1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}"
    return d


def cr_closed(P):
    n = len(P)
    d = f"M{f(P[0][0])} {f(P[0][1])}"
    for i in range(n):
        p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}"
    return d + "Z"


def sketch(P, slip=2.5):
    """Closed outline drawn as one open stroke that overshoots its start."""
    n = len(P)
    k = R.randrange(n)
    seq = P[k:] + P[:k]
    a, b = P[k], P[(k + 1) % n]
    seq = seq + [
        (a[0] + R.uniform(-1, 1) * slip, a[1] + R.uniform(-1, 1) * slip),
        ((a[0] * 0.55 + b[0] * 0.45) + R.uniform(-1, 1) * slip * 1.6,
         (a[1] * 0.55 + b[1] * 0.45) + R.uniform(-1, 1) * slip * 1.6),
    ]
    return cr_open(seq)


def rot(p, a, c=(0, 0)):
    s, co = math.sin(a), math.cos(a)
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * co - y * s, c[1] + x * s + y * co)


def ellipse_pts(cx, cy, rx, ry, a=0.0, n=14, wob=0.04, start=0.0):
    pts = []
    for i in range(n):
        t = start + i * 2 * math.pi / n + R.uniform(-0.08, 0.08)
        r = 1 + R.uniform(-wob, wob)
        pts.append(rot((cx + rx * r * math.cos(t), cy + ry * r * math.sin(t)), a, (cx, cy)))
    return pts


def ln(d, extra=""):
    return f'<path class="ln" d="{d}"{extra}/>'


def fill(d, cls="fl"):
    return f'<path class="{cls}" d="{d}"/>'


def tick(cx, cy, length, ang):
    dx, dy = math.cos(ang) * length / 2, math.sin(ang) * length / 2
    bend = R.uniform(-0.6, 0.6)
    mx, my = cx - dy * bend * 0.3, cy + dx * bend * 0.3
    return ln(f"M{f(cx - dx)} {f(cy - dy)}Q{f(mx)} {f(my)} {f(cx + dx)} {f(cy + dy)}")


def hatch(cx, cy, ang, count=3, length=10, gap=4.5):
    out = []
    nx, ny = -math.sin(ang), math.cos(ang)
    for i in range(count):
        off = (i - (count - 1) / 2) * gap
        L = length * R.uniform(0.6, 1.05)
        out.append(tick(cx + nx * off + R.uniform(-1, 1), cy + ny * off + R.uniform(-1, 1), L, ang + R.uniform(-0.15, 0.15)))
    return "".join(out)


def skin_marks(cx, cy, up):
    """One long, shallow scratch that follows the body, like the pack drawing. Never paired, so it never reads as a face."""
    L = R.uniform(30, 48)
    x0 = cx - L / 2
    sag = up * R.uniform(1.5, 3.5)
    return ln(f"M{f(x0)} {f(cy)}Q{f(x0 + L * 0.5)} {f(cy - sag)} {f(x0 + L)} {f(cy + R.uniform(-1.5, 1.5))}")


def inside(pt, poly):
    x, y = pt
    c = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def stipple(poly, count, size=(2.5, 4.5)):
    xs = [p[0] for p in poly]
    ys = [p[1] for p in poly]
    out = []
    tries = 0
    while len(out) < count and tries < count * 40:
        tries += 1
        p = (R.uniform(min(xs), max(xs)), R.uniform(min(ys), max(ys)))
        if inside(p, poly):
            out.append(tick(p[0], p[1], R.uniform(*size), R.uniform(0, math.pi)))
    return "".join(out)


def offset(d, dx=3.5, dy=2.5):
    return f'<g transform="translate({dx} {dy})">{d}</g>'


# ---------------------------------------------------------------- shapes

def tuber_pts(L, W, tc=1.0, n=16, bend=18, seed_phase=0.0):
    """Top and bottom edges of an elongated, lumpy tuber along x."""
    top, bot = [], []
    for i in range(n + 1):
        t = 0.02 + (tc - 0.02) * i / n
        s = bend * math.sin(math.pi * t)
        wt = W * (math.sin(math.pi * min(t, 0.985)) ** 0.5) * (1 + 0.09 * math.sin(5.3 * t + seed_phase) + R.uniform(-0.025, 0.025))
        wb = W * 0.92 * (math.sin(math.pi * min(t, 0.985)) ** 0.42) * (1 + 0.08 * math.sin(4.1 * t + 1.7) + R.uniform(-0.025, 0.025))
        x = L * t
        top.append((x, s - wt))
        bot.append((x, s + wb))
    return top, bot


def cut_ube():
    """Whole ube cut at one end, cut face toward the viewer's left."""
    L, W = 560, 120
    top, bot = tuber_pts(L, W, tc=1.0, n=18, bend=-14)
    # cut at the start: drop the tapered tip, the face sits at top[0]..bot[0]
    k = 4
    top, bot = top[k:], bot[k:]
    fx = (top[0][0] + bot[0][0]) / 2
    fy = (top[0][1] + bot[0][1]) / 2
    ry = (bot[0][1] - top[0][1]) / 2
    rx = ry * 0.42
    face = ellipse_pts(fx, fy, rx, ry, a=0.04, n=16, wob=0.03, start=-math.pi / 2)
    body = top + list(reversed(bot))
    # fill: body plus face's left half
    left_half = [p for p in face if p[0] <= fx + 1]
    left_half.sort(key=lambda p: -p[1])
    fill_pts = top + list(reversed(bot)) + left_half
    out = [offset(fill(cr_closed(fill_pts)))]
    # body outline: open at the cut, two strokes like a pen would
    out.append(ln(cr_open(top[: len(top) // 2 + 2])))
    out.append(ln(cr_open(top[len(top) // 2:] + [(L * 1.005, -14 * math.sin(math.pi) + 2)] + list(reversed(bot))[: len(bot) // 2 + 1])))
    out.append(ln(cr_open(list(reversed(bot))[len(bot) // 2 - 1:])))
    # root tail
    tx, ty = L * 0.995, 4
    out.append(ln(cr_open([(tx, ty), (tx + 22, ty + 6), (tx + 40, ty + 2), (tx + 58, ty + 10)])))
    out.append(ln(cr_open([(tx + 24, ty + 6), (tx + 34, ty + 18), (tx + 42, ty + 22)])))
    # cut face
    face_fill = ellipse_pts(fx, fy, rx, ry, a=0.04, n=16, wob=0.0)
    out.append(fill(cr_closed(face_fill), "fl2"))
    out.append(ln(sketch(face, 2)))
    inner = ellipse_pts(fx + 2, fy, rx * 0.8, ry * 0.84, a=0.04, n=14, wob=0.035)
    out.append(ln(sketch(inner, 1.5)))
    out.append(stipple(ellipse_pts(fx + 2, fy, rx * 0.66, ry * 0.72, n=12, wob=0), 22, (2, 4)))
    # skin marks: clusters of short strokes following the body
    for t in (0.22, 0.45, 0.68, 0.84):
        i = int(t * (len(top) - 1))
        x, yt = top[i]
        yb = bot[i][1]
        side = R.choice((0.22, 0.3, 0.72, 0.8))
        y = yt + (yb - yt) * side
        out.append(skin_marks(x + R.uniform(-8, 8), y, 1 if side < 0.5 else -1))
    xs = [p[0] for p in fill_pts]
    ys = [p[1] for p in fill_pts]
    return out, (min(xs) - 12, min(ys) - 12, max(xs) - min(xs) + 90, max(ys) - min(ys) + 40)


def slice_disk(R0=100, tilt=0.72, thick=(14, 20), a=0.0, wob=0.035, ring=True, n=16, dried=False):
    """A thick slice: face ellipse plus the skin band behind it."""
    rx, ry = R0, R0 * tilt
    tx, ty = thick
    phi = math.atan2(ty, tx)
    face = ellipse_pts(0, 0, rx, ry, a=a, n=n, wob=wob, start=phi + math.pi / 2)
    back = [(p[0] + tx, p[1] + ty) for p in face]
    # silhouette: face points on the far side, back points on the near side
    half = n // 2
    sil = face[: half + 1] + back[half:] + [back[0]]
    out = [offset(fill(cr_closed(sil)))]
    out.append(fill(cr_closed(face), "fl2"))
    out.append(ln(sketch(sil, 2)))
    out.append(ln(cr_open(face[half:] + [face[0]])))
    if ring:
        inner = [(p[0] * 0.8 + R.uniform(-1, 1), p[1] * 0.8 + R.uniform(-1, 1)) for p in face]
        out.append(ln(sketch(inner, 1.4)))
        out.append(stipple([(p[0] * 0.62, p[1] * 0.62) for p in face], 14 if not dried else 8, (2, 4)))
    # skin band hatching on the near side
    for p in back[half + 1: n - 1: 2]:
        out.append(tick(p[0] - tx * 0.45, p[1] - ty * 0.45, 7, phi + R.uniform(-0.3, 0.3)))
    xs = [p[0] for p in sil]
    ys = [p[1] for p in sil]
    pad = 10
    return out, (min(xs) - pad, min(ys) - pad, max(xs) - min(xs) + 2 * pad + 4, max(ys) - min(ys) + 2 * pad + 4)


def dried_slice(R0=70, a=0.0):
    """Thinner, crinkled, curled slice."""
    n = 22
    rx, ry = R0, R0 * 0.62
    face = []
    for i in range(n):
        t = i * 2 * math.pi / n
        r = 1 + 0.06 * math.sin(7 * t + R.uniform(0, 1)) + R.uniform(-0.04, 0.04)
        curl = 10 * math.cos(t) ** 2
        face.append(rot((rx * r * math.cos(t), ry * r * math.sin(t) - curl), a))
    back = [(p[0] + 3, p[1] + 7) for p in face]
    half = n // 2
    sil = face[: half + 1] + back[half:] + [back[0]]
    out = [offset(fill(cr_closed(sil)))]
    out.append(fill(cr_closed(face), "fl2"))
    out.append(ln(sketch(sil, 1.6)))
    out.append(ln(cr_open(face[half:] + [face[0]])))
    out.append(stipple([(p[0] * 0.65, p[1] * 0.6) for p in face], 9, (2, 3.5)))
    # wrinkle lines
    for _ in range(3):
        cx, cy = R.uniform(-rx * 0.4, rx * 0.4), R.uniform(-ry * 0.35, ry * 0.2)
        out.append(ln(cr_open([(cx - 12, cy), (cx - 3, cy - 3), (cx + 6, cy + 1), (cx + 14, cy - 2)])))
    xs = [p[0] for p in sil]
    ys = [p[1] for p in sil]
    return out, (min(xs) - 10, min(ys) - 10, max(xs) - min(xs) + 24, max(ys) - min(ys) + 24)


def crumbs():
    out = []
    pts_all = []
    for cx, cy, s in ((0, 0, 16), (40, 14, 11), (78, -4, 13), (22, 34, 9), (62, 38, 8), (100, 26, 7), (118, 4, 5), (8, 60, 5)):
        pts = ellipse_pts(cx, cy, s, s * 0.7, a=R.uniform(0, 3), n=6, wob=0.25)
        out.append(offset(fill(cr_closed(pts)), 2, 1.5))
        out.append(ln(sketch(pts, 1)))
        pts_all += pts
    for _ in range(14):
        out.append(tick(R.uniform(-10, 130), R.uniform(20, 70), R.uniform(2, 3.5), R.uniform(0, 3)))
    xs = [p[0] for p in pts_all]
    ys = [p[1] for p in pts_all]
    return out, (min(xs) - 14, min(ys) - 14, max(xs) - min(xs) + 30, max(ys) - min(ys) + 50)


def powder():
    """A soft mound of powder on a flat surface."""
    W, H = 230, 96
    top = []
    for i in range(15):
        t = i / 14
        x = -W / 2 + W * t
        y = -H * (math.sin(math.pi * t) ** 1.25) * (1 + R.uniform(-0.04, 0.04)) + 6 * math.sin(9 * t)
        top.append((x, y))
    base = [(W / 2 + 10, 10), (W * 0.2, 20), (-W * 0.2, 19), (-W / 2 - 12, 9)]
    pts = top + base
    out = [offset(fill(cr_closed(pts)))]
    out.append(ln(cr_open([(-W / 2 - 30, 12)] + top + [(W / 2 + 34, 13)])))
    out.append(ln(cr_open([(-W / 2 - 14, 11), (-W * 0.2, 20), (W * 0.2, 21), (W / 2 + 12, 11)])))
    out.append(stipple(pts, 40, (2, 3.5)))
    for _ in range(18):
        x = R.uniform(-W / 2 - 40, W / 2 + 40)
        out.append(tick(x, R.uniform(10, 26), R.uniform(1.8, 3), R.uniform(0, 3)))
    return out, (-W / 2 - 50, -H - 20, W + 100, H + 52)


def leaf(H=120, W=96, a=0.0, cx=0.0, cy=0.0):
    """Heart-shaped ube leaf, stem at origin, tip up, then rotated."""
    right = [(0, -H), (W * 0.17, -H * 0.8), (W * 0.42, -H * 0.55), (W * 0.52, -H * 0.24),
             (W * 0.47, H * 0.03), (W * 0.29, H * 0.14), (W * 0.1, H * 0.1)]
    j = lambda p, s=3: (p[0] + R.uniform(-s, s), p[1] + R.uniform(-s, s))
    pts = [j(p) for p in right] + [(0, 0)] + [j((-p[0] * R.uniform(0.92, 1.04), p[1])) for p in reversed(right[1:])]
    T = lambda p: (rot(p, a)[0] + cx, rot(p, a)[1] + cy)
    pts = [T(p) for p in pts]
    out = [offset(fill(cr_closed(pts)))]
    out.append(ln(sketch(pts, 2)))
    mid = [T(p) for p in ((0, 2), (2, -H * 0.35), (-1, -H * 0.65), (1, -H * 0.9))]
    out.append(ln(cr_open(mid)))
    for sgn in (1, -1):
        v = [T(p) for p in ((0, -2), (sgn * W * 0.24, -H * 0.3), (sgn * W * 0.22, -H * 0.62), (sgn * W * 0.07, -H * 0.86))]
        out.append(ln(cr_open(v)))
        v2 = [T(p) for p in ((0, -2), (sgn * W * 0.3, -H * 0.06), (sgn * W * 0.38, -H * 0.22))]
        out.append(ln(cr_open(v2)))
    stem = [T(p) for p in ((0, 0), (3, H * 0.15), (-2, H * 0.32))]
    out.append(ln(cr_open(stem)))
    return out, pts


def vine():
    out = []
    path = [(0, 40), (60, 18), (130, 30), (200, 4), (270, 14), (330, -10), (380, 2)]
    out.append(ln(cr_open([(x + R.uniform(-2, 2), y + R.uniform(-2, 2)) for x, y in path])))
    allpts = list(path)
    for (x, y), a, h in (((90, 22), -0.5, 82), ((205, 4), 0.45, 104), ((305, -2), -0.2, 70)):
        o, pts = leaf(H=h, W=h * 0.82, a=a, cx=x, cy=y - 4)
        out += o
        allpts += pts
    # tendrils
    for x0, y0, d in ((150, 28, 1), (350, -6, -1)):
        pts = []
        for i in range(22):
            t = i / 21
            r = 22 * (1 - t) + 2
            ang = d * (t * 2.6 * math.pi)
            pts.append((x0 + d * 30 * t + r * math.sin(ang) * 0.9, y0 + 16 + r * (1 - math.cos(ang)) * 0.7))
        out.append(ln(cr_open(pts)))
        allpts += pts
    xs = [p[0] for p in allpts]
    ys = [p[1] for p in allpts]
    return out, (min(xs) - 14, min(ys) - 14, max(xs) - min(xs) + 30, max(ys) - min(ys) + 30)


def plant():
    """Ube plant in section: a stake, the vine climbing it with heart leaves, the soil line,
    and the tuber underground on the end of the stem. Parts are grouped so motion can grow them in order."""
    g = lambda cls, parts: f'<g class="{cls}">' + "".join(parts) + "</g>"
    sx = 300  # stake / stem x
    stake = [ln(cr_open([(sx - 2, 30), (sx + 1, -120), (sx - 1, -260), (sx + 2, -370)])),
             ln(cr_open([(sx + 7, 24), (sx + 9, -150), (sx + 6, -368)]))]
    # vine: a loose spiral up the stake
    pts = []
    for i in range(60):
        t = i / 59
        y = 10 - t * 350
        x = sx + 4 + math.sin(t * 5.2 * math.pi) * (26 - 10 * t)
        pts.append((x + R.uniform(-1.2, 1.2), y))
    vine_line = [ln(cr_open(pts))]
    leaves = []
    allpts = list(pts)
    for t, side, h in ((0.2, 1, 92), (0.36, -1, 104), (0.55, 1, 96), (0.72, -1, 84), (0.9, 1, 70)):
        i = int(t * 59)
        x, y = pts[i]
        o, lp = leaf(H=h, W=h * 0.84, a=side * R.uniform(0.75, 1.05), cx=x, cy=y)
        leaves.append(g("g-leaf", o))
        allpts += lp
    # tendril at the top
    tp = []
    x0, y0 = pts[-1]
    for i in range(20):
        t = i / 19
        r = 16 * (1 - t) + 2
        a = t * 2.4 * math.pi
        tp.append((x0 + 20 * t + r * math.sin(a), y0 - 10 - r * (1 - math.cos(a)) * 0.7))
    vine_line.append(ln(cr_open(tp)))
    # soil: one long line with short ticks and stipple below
    soil = [ln(cr_open([(20, 32), (160, 27), (300, 34), (450, 26), (590, 31)]))]
    for x in range(40, 580, 34):
        soil.append(tick(x + R.uniform(-6, 6), 46 + R.uniform(-4, 8), R.uniform(6, 11), R.uniform(-0.3, 0.3)))
    for _ in range(26):
        x, y = R.uniform(30, 570), R.uniform(55, 250)
        soil.append(f'<circle class="fl2" cx="{f(x)}" cy="{f(y)}" r="{f(R.uniform(1.4, 2.6))}"/>')
    # stem down from the stake to the tuber
    stem = [ln(cr_open([(sx + 4, 30), (sx - 4, 70), (sx + 6, 108), (sx + 2, 132)]))]
    # tuber: lies along the ground, hanging off the stem end
    L, W = 330, 62
    top, bot = tuber_pts(L, W, tc=1.0, n=18, bend=-10, seed_phase=0.7)
    ox, oy = sx - L * 0.48, 182
    top = [(x + ox, y + oy) for x, y in top]
    bot = [(x + ox, y + oy) for x, y in bot]
    body = top + list(reversed(bot))
    tub = [offset(fill(cr_closed(body))), ln(sketch(body, 2))]
    for t in (0.22, 0.45, 0.68):
        i = int(t * (len(top) - 1))
        x, yt = top[i]
        yb = bot[i][1]
        tub.append(skin_marks(x, yt + (yb - yt) * 0.32, 1))
    # thin roots
    for t, d in ((0.3, 1), (0.55, 1), (0.8, 1), (0.12, -1)):
        i = int(t * (len(bot) - 1))
        x, y = bot[i]
        tub.append(ln(cr_open([(x, y - 2), (x + d * 8, y + 16), (x + d * 4, y + 32), (x + d * 12, y + 44)])))
    for x0, y0, d in ((top[0][0], (top[0][1] + bot[0][1]) / 2, -1), (top[-1][0], (top[-1][1] + bot[-1][1]) / 2, 1)):
        tub.append(ln(cr_open([(x0, y0), (x0 + d * 16, y0 + 5), (x0 + d * 30, y0 + 1)])))
    allpts += body + [(20, 32), (590, 250)]
    parts = [g("g-soil", soil), g("g-stake", stake), g("g-stem", stem), g("g-tuber", tub), g("g-vine", vine_line), g("g-leaves", leaves)]
    xs = [p[0] for p in allpts]
    ys = [p[1] for p in allpts]
    return parts, (min(xs) - 14, min(ys) - 14, max(xs) - min(xs) + 28, max(ys) - min(ys) + 40)


def whisk():
    out = []
    # handle along -x
    h = [(-150, -9), (-90, -10.5), (-30, -9.5), (0, -8), (0, 8), (-30, 9.5), (-90, 10.5), (-150, 9)]
    out.append(offset(fill(cr_closed(h))))
    out.append(ln(sketch(h, 1.2)))
    out.append(ln(cr_open([(-6, -12), (-4, 0), (-6, 12)])))
    out.append(ln(cr_open([(-136, -3), (-134, 3)])))
    # wire loops
    L = 170
    for k, wmax in enumerate((40, 26, 10, -18, -34)):
        pts = []
        for i in range(12):
            s = i / 11
            y = wmax * (s ** 0.55) * math.sqrt(max(0, 1 - s ** 3.2))
            pts.append((L * s, y + R.uniform(-0.6, 0.6)))
        pts_back = []
        for i in range(11, -1, -1):
            s = i / 11
            y = -wmax * 0.18 * (s ** 0.6) * math.sqrt(max(0, 1 - s ** 3)) + wmax * 0.0
            pts_back.append((L * s * (1 - 0.01 * k), y * (1 - s * 0.2)))
        out.append(ln(cr_open(pts + pts_back[1:])))
    return out, (-162, -50, 352, 100)


def glass(H=190, R0=62, layers=True):
    top = ellipse_pts(0, 0, R0, R0 * 0.2, n=12, wob=0.02, start=math.pi)
    bx, by = R0 * 0.8, H
    side_l = [(-R0, 0), (-R0 * 0.93, H * 0.45), (-bx, by)]
    side_r = [(R0, 0), (R0 * 0.94, H * 0.5), (bx, by)]
    bottom = ellipse_pts(0, by, bx, bx * 0.2, n=12, wob=0.02)
    out = []
    lvl = H * 0.2
    rl = R0 * (1 - 0.2 * 0.2)
    liquid = [(-rl, lvl), (-R0 * 0.94, H * 0.55), (-bx, by)] + [(0, by + bx * 0.2)] + [(bx, by), (R0 * 0.95, H * 0.55), (rl, lvl), (0, lvl + rl * 0.18)]
    out.append(offset(fill(cr_closed(liquid), "fl2"), 3, 2))
    split = H * 0.5
    rs = R0 * 0.95
    lower = [(-rs, split), (-R0 * 0.88, H * 0.75), (-bx, by), (0, by + bx * 0.2), (bx, by), (R0 * 0.9, H * 0.75), (rs, split), (rs * 0.4, split + 8), (-rs * 0.3, split - 6)]
    out.append(offset(fill(cr_closed(lower)), 3, 2))
    out.append(ln(sketch(top, 1.5)))
    out.append(ln(cr_open(side_l)))
    out.append(ln(cr_open(side_r)))
    out.append(ln(cr_open(bottom[1:7])))
    out.append(ln(cr_open([(-rl + 3, lvl + 2), (-rl * 0.3, lvl + rl * 0.17), (rl * 0.4, lvl + rl * 0.16), (rl - 4, lvl + 2)])))
    if layers:
        # ube settling into milk: a loose wave and a curl
        out.append(ln(cr_open([(-rs + 4, split), (-rs * 0.4, split - 9), (rs * 0.1, split + 6), (rs * 0.6, split - 4), (rs - 4, split + 2)])))
        out.append(ln(cr_open([(-20, split + 2), (-30, split - 22), (-6, split - 40), (16, split - 26), (2, split - 14)])))
        out.append(ln(cr_open([(22, split + 4), (30, split - 16), (14, split - 30)])))
    # ice
    for cx, cy, s, a in ((-18, lvl + 18, 14, 0.3), (20, lvl + 30, 12, -0.5)):
        sq = [rot(p, a, (cx, cy)) for p in ((cx - s, cy - s * 0.8), (cx + s, cy - s), (cx + s * 0.9, cy + s * 0.9), (cx - s * 1.05, cy + s * 0.8))]
        out.append(ln(sketch(sq, 1)))
    # shine
    out.append(ln(cr_open([(R0 * 0.72, H * 0.12), (R0 * 0.7, H * 0.3)])))
    return out, (-R0 - 12, -R0 * 0.3, 2 * R0 + 28, H + R0 * 0.5)


def slice_stack(count):
    """Pack-picker glyph: one, two or three slices stacked like pouches."""
    out = []
    boxes = []
    for i in range(count):
        o, box = slice_disk(R0=30, tilt=0.42, thick=(0, 9), a=0, wob=0.05, ring=True, n=12)
        dy = -i * 13
        dx = (i - (count - 1) / 2) * 6
        out.append(f'<g transform="translate({f(dx)} {f(dy)})">{"".join(o)}</g>')
        boxes.append((box[0] + dx, box[1] + dy, box[2], box[3]))
    x0 = min(b[0] for b in boxes)
    y0 = min(b[1] for b in boxes)
    x1 = max(b[0] + b[2] for b in boxes)
    y1 = max(b[1] + b[3] for b in boxes)
    out = list(reversed(out))
    # draw bottom slice first
    out = list(reversed(out))
    return out, (x0, y0, x1 - x0, y1 - y0)



def whole_ube():
    L, W = 520, 104
    top, bot = tuber_pts(L, W, tc=1.0, n=18, bend=-12, seed_phase=1.3)
    body = top + list(reversed(bot))
    out = [offset(fill(cr_closed(body)))]
    out.append(ln(sketch(body, 2.2)))
    for t in (0.2, 0.42, 0.63, 0.8):
        i = int(t * (len(top) - 1))
        x, yt = top[i]
        yb = bot[i][1]
        side = R.choice((0.22, 0.3, 0.72, 0.8))
        out.append(skin_marks(x + R.uniform(-8, 8), yt + (yb - yt) * side, 1 if side < 0.5 else -1))
    for x0, y0, d in ((L * 0.99, -2, 1), (L * 0.015, 0, -1)):
        out.append(ln(cr_open([(x0, y0), (x0 + d * 20, y0 + 6), (x0 + d * 38, y0 + 1), (x0 + d * 54, y0 + 9)])))
    xs = [p[0] for p in body]; ys = [p[1] for p in body]
    return out, (min(xs) - 70, min(ys) - 14, max(xs) - min(xs) + 140, max(ys) - min(ys) + 34)


def mug():
    R0, H = 78, 120
    top = ellipse_pts(0, 0, R0, R0 * 0.26, n=14, wob=0.015, start=math.pi)
    sl = [(-R0, 0), (-R0 * 0.99, H * 0.5), (-R0 * 0.9, H)]
    sr = [(R0, 0), (R0 * 0.99, H * 0.5), (R0 * 0.9, H)]
    base = [(-R0 * 0.9, H), (-R0 * 0.4, H + R0 * 0.2), (R0 * 0.4, H + R0 * 0.21), (R0 * 0.9, H)]
    body = sl + list(reversed(sr))
    out = [offset(fill(cr_closed([(-R0, 0), (-R0 * 0.99, H * 0.5), (-R0 * 0.9, H), (0, H + R0 * 0.21), (R0 * 0.9, H), (R0 * 0.99, H * 0.5), (R0, 0), (0, R0 * 0.26)])), 3, 2)]
    surf = ellipse_pts(0, 6, R0 * 0.9, R0 * 0.2, n=14, wob=0.02)
    out.append(fill(cr_closed(surf), "fl2"))
    out.append(ln(sketch(top, 1.4)))
    out.append(ln(cr_open(sl))); out.append(ln(cr_open(sr))); out.append(ln(cr_open(base)))
    # foam swirl
    out.append(ln(cr_open([(-40, 6), (-18, -4), (10, 2), (24, 10), (6, 16), (-12, 9), (0, 4), (14, 6)])))
    # handle
    h1 = [(R0 * 0.98, H * 0.18), (R0 + 40, H * 0.12), (R0 + 52, H * 0.42), (R0 + 30, H * 0.72), (R0 * 0.95, H * 0.74)]
    h2 = [(R0 * 0.99, H * 0.32), (R0 + 24, H * 0.3), (R0 + 30, H * 0.46), (R0 + 18, H * 0.6), (R0 * 0.97, H * 0.6)]
    out.append(ln(cr_open(h1))); out.append(ln(cr_open(h2)))
    # steam
    for x in (-24, 6, 32):
        out.append(ln(cr_open([(x, -22), (x + 8, -40), (x - 4, -58), (x + 6, -76)])))
    return out, (-R0 - 14, -90, 2 * R0 + 80, H + R0 * 0.21 + 104)


def spoon():
    out = []
    bowl = ellipse_pts(0, 0, 46, 26, a=-0.08, n=12, wob=0.03)
    out.append(offset(fill(cr_closed(bowl))))
    out.append(ln(sketch(bowl, 1.4)))
    heap = [(-38, -2), (-24, -22), (-4, -30), (18, -24), (36, -6)]
    out.append(fill(cr_closed(heap + [(20, 6), (-20, 6)]), "fl"))
    out.append(ln(cr_open(heap)))
    out.append(stipple([(-30, -4), (-4, -26), (30, -6), (0, 2)], 10, (2, 3)))
    out.append(ln(cr_open([(44, -4), (110, -16), (190, -30), (210, -32)])))
    out.append(ln(cr_open([(44, 8), (110, -4), (190, -20), (212, -24)])))
    out.append(ln(cr_open([(210, -32), (218, -29), (212, -24)])))
    return out, (-58, -44, 290, 80)


PH = {
    "luzon": [(120.6,18.5),(121.2,18.6),(122.2,18.5),(122.3,17.1),(122.2,16.2),(121.6,15.8),(121.6,14.9),(122.0,14.2),(122.6,14.3),(123.0,13.8),(123.8,13.8),(124.1,13.0),(124.0,12.6),(123.3,13.0),(122.6,13.2),(122.0,13.6),(121.5,13.8),(120.9,13.9),(120.6,14.4),(120.9,14.6),(120.6,14.8),(120.2,14.8),(119.9,15.6),(119.8,16.3),(120.3,16.5),(120.4,17.5)],
    "mindoro": [(120.4,13.5),(121.2,13.4),(121.5,12.9),(121.3,12.2),(120.9,12.4),(120.6,12.9)],
    "palawan": [(119.3,11.4),(119.6,11.0),(119.2,10.2),(118.6,9.5),(117.9,8.8),(117.2,8.4),(117.5,8.9),(118.3,9.8),(118.9,10.6)],
    "panay": [(121.9,11.9),(122.6,11.6),(123.1,11.2),(122.6,10.7),(122.0,10.5),(121.9,11.0)],
    "negros": [(122.9,10.9),(123.5,10.8),(123.3,10.0),(123.1,9.3),(122.6,9.4),(122.4,9.9),(122.9,10.5)],
    "cebu": [(123.9,11.3),(124.1,10.9),(123.9,10.4),(123.6,9.8),(123.3,9.5),(123.4,9.9),(123.7,10.6)],
    "bohol": [(123.8,10.1),(124.4,10.15),(124.6,9.8),(124.3,9.6),(123.8,9.6),(123.7,9.8)],
    "leyte": [(124.3,11.6),(125.0,11.3),(125.0,10.7),(125.2,10.2),(124.8,10.0),(124.6,10.6),(124.4,11.0)],
    "samar": [(124.3,12.5),(125.2,12.6),(125.7,12.0),(125.7,11.2),(125.0,11.1),(124.8,11.5),(124.3,12.0)],
    "masbate": [(123.2,12.6),(123.8,12.3),(123.9,12.1),(123.2,12.1)],
    "mindanao": [(121.9,7.0),(122.2,7.6),(122.8,7.9),(123.4,8.6),(124.2,8.5),(124.8,9.0),(125.5,9.8),(126.0,9.3),(126.4,8.3),(126.6,7.3),(126.2,6.4),(125.6,5.9),(125.3,6.3),(124.9,5.8),(124.2,6.3),(124.0,7.2),(123.6,7.8),(122.9,7.5),(122.2,6.9)],
}
MAP_BOX = (116.6, 19.2, 127.2, 4.8)  # lon0, lat0, lon1, lat1
MAP_S = 60


def geo(lon, lat):
    return ((lon - MAP_BOX[0]) * MAP_S, (MAP_BOX[1] - lat) * MAP_S)


def ph_map():
    out = []
    W = (MAP_BOX[2] - MAP_BOX[0]) * MAP_S
    H = (MAP_BOX[1] - MAP_BOX[3]) * MAP_S
    for name, pts in PH.items():
        P = [geo(*p) for p in pts]
        # densify and wobble, so coasts read as drawn, not traced
        Q = []
        for k in range(len(P)):
            a, b = P[k], P[(k + 1) % len(P)]
            Q.append((a[0] + R.uniform(-2, 2), a[1] + R.uniform(-2, 2)))
            Q.append(((a[0] + b[0]) / 2 + R.uniform(-3, 3), (a[1] + b[1]) / 2 + R.uniform(-3, 3)))
        cls = "fl" if name in ("bohol", "panay") else "fl2"
        out.append(f'<g class="isle isle-{name}">' + offset(fill(cr_closed(Q), cls)) + ln(sketch(Q, 2)) + "</g>")
    # a few sea strokes
    for x, y in ((80, 520), (520, 300), (470, 760), (130, 720)):
        out.append(ln(f"M{x} {y}q10 -6 20 0t20 0"))
    return out, (0, 0, W, H)


def pin():
    pts = [(0, 0), (-14, -22), (-15, -36), (-8, -47), (0, -50), (9, -46), (15, -35), (13, -21)]
    out = [f'<path class="fl-pin" d="{cr_closed(pts)}"/>', ln(sketch(pts, 1)), ln(sketch(ellipse_pts(0, -34, 5.5, 5.5, n=7, wob=0.05), 0.6))]
    return out, (-20, -56, 40, 60)

def symbol(id_, parts, box):
    vb = " ".join(f(v) for v in box)
    return f'<symbol id="{id_}" viewBox="{vb}">{"".join(parts)}</symbol>'


def main():
    syms = []
    syms.append(symbol("ube-cut", *cut_ube()))
    syms.append(symbol("ube-whole", *whole_ube()))
    syms.append(symbol("slice-a", *slice_disk(R0=100, tilt=0.78, thick=(16, 20), a=-0.35)))
    syms.append(symbol("slice-b", *slice_disk(R0=92, tilt=0.6, thick=(10, 22), a=0.5)))
    syms.append(symbol("slice-c", *slice_disk(R0=96, tilt=0.7, thick=(-14, 20), a=0.15)))
    syms.append(symbol("slice-d", *slice_disk(R0=64, tilt=0.66, thick=(8, 16), a=-0.2)))
    syms.append(symbol("dried-a", *dried_slice(R0=72, a=-0.12)))
    syms.append(symbol("dried-b", *dried_slice(R0=62, a=0.2)))
    syms.append(symbol("crumbs", *crumbs()))
    syms.append(symbol("powder", *powder()))
    syms.append(symbol("vine", *vine()))
    syms.append(symbol("plant", *plant()))
    o, pts = leaf(H=130, W=110)
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    syms.append(symbol("leaf", o, (min(xs) - 12, min(ys) - 12, max(xs) - min(xs) + 28, max(ys) - min(ys) + 70)))
    syms.append(symbol("whisk", *whisk()))
    syms.append(symbol("glass", *glass()))
    syms.append(symbol("mug", *mug()))
    syms.append(symbol("spoon", *spoon()))
    syms.append(symbol("map-ph", *ph_map()))
    syms.append(symbol("pin", *pin()))
    for c in (1, 2, 3):
        syms.append(symbol(f"stack-{c}", *slice_stack(c)))
    sprite = '<svg class="sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' + "".join(syms) + "</svg>"
    out = ROOT / "src" / "partials" / "sprite.svg"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(sprite, encoding="utf-8")
    W = (MAP_BOX[2] - MAP_BOX[0]) * MAP_S
    H = (MAP_BOX[1] - MAP_BOX[3]) * MAP_S
    pts = {"bohol": geo(124.15, 9.86), "antique": geo(122.0, 11.05)}
    (ROOT / "src" / "partials" / "map-points.json").write_text(
        __import__("json").dumps({k: [round(x / W * 100, 2), round(y / H * 100, 2)] for k, (x, y) in pts.items()}), encoding="utf-8")
    print(f"sprite: {len(sprite)/1024:.1f} KB, {len(syms)} symbols")


if __name__ == "__main__":
    main()
