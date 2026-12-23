"""Shrink a tall screenshot into viewable chunks: python tools/view.py shots/x.png [chunk_px_css]"""
import sys
from PIL import Image
f = sys.argv[1]
chunk = int(sys.argv[2]) if len(sys.argv) > 2 else 2400
im = Image.open(f)
w, h = im.size
scale = 2 if w < 1200 else 1
css_w, css_h = w // scale, h // scale
im = im.resize((css_w, css_h))
outs = []
for i, y in enumerate(range(0, css_h, chunk)):
    o = f.replace(".png", f"__{i}.png")
    im.crop((0, y, css_w, min(css_h, y + chunk))).save(o)
    outs.append(o)
print("\n".join(outs))
