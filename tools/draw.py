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
    """Loose curved scratches that follow the body, like the pack drawing."""
    out = []
    n = R.choice((1, 2, 2, 3))
    for i in range(n):
        L = R.uniform(14, 26)
        x0 = cx + R.uniform(-6, 6) + i * R.uniform(5, 9)
        y0 = cy + i * up * R.uniform(3, 6)
        sag = up * R.uniform(3, 7)
        out.append(ln(f"M{f(x0)} {f(y0)}Q{f(x0 + L * 0.5)} {f(y0 - sag)} {f(x0 + L)} {f(y0 + R.uniform(-2, 2))}"))
    return "".join(out)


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
    for t in (0.18, 0.31, 0.47, 0.6, 0.74, 0.86):
        i = int(t * (len(top) - 1))
        x, yt = top[i]
        yb = bot[i][1]
        side = R.choice((0.22, 0.3, 0.72, 0.8))
        y = yt + (yb - yt) * side
        out.append(skin_marks(x + R.uniform(-8, 8), y, 1 if side < 0.5 else -1))
    # eyes
    for t, side in ((0.4, 0.55), (0.68, 0.4), (0.9, 0.6)):
        i = int(t * (len(top) - 1))
        x = top[i][0]
        y = top[i][1] + (bot[i][1] - top[i][1]) * side
        out.append(ln(sketch(ellipse_pts(x, y, 6, 3.2, a=R.uniform(-0.4, 0.4), n=7, wob=0.08), 0.8)))
        out.append(tick(x + 9, y - 4, 5, 0.8))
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


def symbol(id_, parts, box):
    vb = " ".join(f(v) for v in box)
    return f'<symbol id="{id_}" viewBox="{vb}">{"".join(parts)}</symbol>'


def main():
    syms = []
    syms.append(symbol("ube-cut", *cut_ube()))
    syms.append(symbol("slice-a", *slice_disk(R0=100, tilt=0.78, thick=(16, 20), a=-0.35)))
    syms.append(symbol("slice-b", *slice_disk(R0=92, tilt=0.6, thick=(10, 22), a=0.5)))
    syms.append(symbol("slice-c", *slice_disk(R0=96, tilt=0.7, thick=(-14, 20), a=0.15)))
    syms.append(symbol("slice-d", *slice_disk(R0=64, tilt=0.66, thick=(8, 16), a=-0.2)))
    syms.append(symbol("dried-a", *dried_slice(R0=72, a=-0.12)))
    syms.append(symbol("dried-b", *dried_slice(R0=62, a=0.2)))
    syms.append(symbol("crumbs", *crumbs()))
    syms.append(symbol("powder", *powder()))
    syms.append(symbol("vine", *vine()))
    o, pts = leaf(H=130, W=110)
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    syms.append(symbol("leaf", o, (min(xs) - 12, min(ys) - 12, max(xs) - min(xs) + 28, max(ys) - min(ys) + 70)))
    syms.append(symbol("whisk", *whisk()))
    syms.append(symbol("glass", *glass()))
    for c in (1, 2, 3):
        syms.append(symbol(f"stack-{c}", *slice_stack(c)))
    sprite = '<svg class="sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' + "".join(syms) + "</svg>"
    idx = ROOT / "prototype" / "index.html"
    html = idx.read_text(encoding="utf-8")
    html = re.sub(r"<!--ART-->.*?<!--/ART-->", lambda m: "<!--ART-->" + sprite + "<!--/ART-->", html, flags=re.S)
    # give every <svg><use href="#x"/></svg> its drawing's real proportions
    vbs = dict(re.findall(r'<symbol id="([\w-]+)" viewBox="([^"]+)"', sprite))
    def add_vb(m):
        tag, sid = m.group(1), m.group(2)
        tag = re.sub(r' viewBox="[^"]*"', "", tag)
        w, h = vbs[sid].split()[2:]
        return f'{tag[:-1]} viewBox="0 0 {w} {h}"><use href="#{sid}"/>'
    html = re.sub(r'(<svg(?![^>]*class="sprite")[^>]*>)<use href="#([\w-]+)"/>', add_vb, html)
    idx.write_text(html, encoding="utf-8")
    print(f"sprite: {len(sprite)/1024:.1f} KB, {len(syms)} symbols")


if __name__ == "__main__":
    main()
