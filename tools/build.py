"""Build the static demo: src/ -> site/.

    python tools/build.py

- src/pages/*.html: <!--#include name--> pulls src/partials/name.html
- <!--SPRITE--> becomes an inline sprite holding only the symbols the page uses
  (found in the page markup plus any `<!--uses: id id-->` hints for JS-rendered art)
- every <svg ...><use href="#id"/> gets the symbol's proportions as viewBox
- src/assets, prototype fonts and vendor libraries are copied over
"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "site"

sprite = (SRC / "partials" / "sprite.svg").read_text(encoding="utf-8")
symbols = {m.group(2): m.group(1) for m in re.finditer(r'(<symbol id="([\w-]+)".*?</symbol>)', sprite, re.S)}
viewboxes = dict(re.findall(r'<symbol id="([\w-]+)" viewBox="([^"]+)"', sprite))


def include(html, depth=0):
    def rep(m):
        part = (SRC / "partials" / f"{m.group(1)}.html").read_text(encoding="utf-8")
        return include(part, depth + 1) if depth < 4 else part
    return re.sub(r"<!--#include ([\w-]+)-->", rep, html)


def add_viewbox(html):
    def rep(m):
        tag, sid = m.group(1), m.group(2)
        if sid not in viewboxes or "viewBox" in tag:
            return m.group(0)
        w, h = viewboxes[sid].split()[2:]
        return f'{tag[:-1]} viewBox="0 0 {w} {h}"><use href="#{sid}"/>'
    return re.sub(r'(<svg[^>]*>)<use href="#([\w-]+)"/>', rep, html)


def page_scripts(html):
    """The page's own modules and everything they import."""
    todo = [SRC / "assets" / "js" / m for m in re.findall(r'assets/js/([\w-]+\.js)', html)]
    seen = set()
    while todo:
        f = todo.pop()
        if f in seen or not f.exists():
            continue
        seen.add(f)
        todo += [f.parent / m for m in re.findall(r'from "\./([\w-]+\.js)"|import\("\./([\w-]+\.js)"\)', f.read_text(encoding="utf-8")) for m in m if m]
    return seen


def inline_css(html):
    """Inline the page's stylesheets: no render-blocking CSS requests."""
    def rep(m):
        css = (SRC / "assets" / "css" / m.group(1)).read_text(encoding="utf-8")
        css = css.replace('url("../fonts/', 'url("assets/fonts/')
        css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
        css = re.sub(r"\s*\n\s*", "\n", css)
        return f"<style>{css}</style>"
    return re.sub(r'<link rel="stylesheet" href="assets/css/([\w-]+\.css)">', rep, html)


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SRC / "assets", OUT / "assets")
    shutil.copytree(ROOT / "prototype" / "fonts", OUT / "assets" / "fonts")
    vendor = OUT / "assets" / "vendor"
    vendor.mkdir(parents=True)
    for f in ("gsap/dist/gsap.min.js", "gsap/dist/ScrollTrigger.min.js", "lenis/dist/lenis.min.js"):
        shutil.copy(ROOT / "node_modules" / f, vendor)
    for page in sorted((SRC / "pages").glob("*.html")):
        html = include(page.read_text(encoding="utf-8"))
        used = set(re.findall(r'href="#([\w-]+)"', html))
        for hint in re.findall(r"<!--uses: ([^>]*)-->", html):
            used.update(hint.split())
        for js in page_scripts(html):
            used.update(re.findall(r'href="#([\w-]+)"', js.read_text(encoding="utf-8")))
        page_sprite = '<svg class="sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' + "".join(
            symbols[s] for s in sorted(used) if s in symbols) + "</svg>"
        html = html.replace("<!--SPRITE-->", page_sprite)
        html = re.sub(r"<!--uses: [^>]*-->\n?", "", html)
        html = add_viewbox(html)
        html = inline_css(html)
        html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<link rel="icon" href="assets/img/logo-96.png" type="image/png">\n<link rel="apple-touch-icon" href="assets/img/logo-192.png">', 1)
        html = html.replace('url("assets/fonts/', 'url("/assets/fonts/') if page.name == "404.html" else html
        if page.name == "404.html":
            # served at any depth, so every link must start at the site root
            html = re.sub(r'(href|src)="(?!https?:|#|/|mailto:)', r'\1="/', html)
            html = html.replace('from "./assets/', 'from "/assets/')
        (OUT / page.name).write_text(html, encoding="utf-8")
        print(f"{page.name:22} {len(html)/1024:6.1f} KB")


if __name__ == "__main__":
    build()
