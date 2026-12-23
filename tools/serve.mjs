// Small static server for site/: clean URLs, a real 404 page, gzip, noindex. No dependencies.
//   node tools/serve.mjs [port]
// Environment (all optional):
//   PORT        port to listen on (default 8080)
//   HOST        address to listen on (default 127.0.0.1; use 0.0.0.0 in a container)
//   BASIC_AUTH  "user:password" to put the whole site behind a browser password prompt
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { timingSafeEqual } from "node:crypto";

const root = resolve(import.meta.dirname, "..", "site");
const port = Number(process.argv[2] || process.env.PORT || 8080);
const host = process.env.HOST || "127.0.0.1";
const auth = process.env.BASIC_AUTH ? Buffer.from(`Basic ${Buffer.from(process.env.BASIC_AUTH).toString("base64")}`) : null;
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8",
};

const isFile = async (p) => { try { return (await stat(p)).isFile(); } catch { return false; } };

function authorised(req) {
  if (!auth) return true;
  const given = Buffer.from(req.headers.authorization || "");
  return given.length === auth.length && timingSafeEqual(given, auth);
}

createServer(async (req, res) => {
  const base = { "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" };
  const url = new URL(req.url, "http://x");

  if (url.pathname === "/healthz") { res.writeHead(200, { ...base, "Content-Type": "text/plain" }).end("ok"); return; }
  if (!authorised(req)) {
    res.writeHead(401, { ...base, "WWW-Authenticate": 'Basic realm="Ubeba demo", charset="UTF-8"', "Content-Type": "text/plain" }).end("Password needed");
    return;
  }

  // Clean URLs: /shop.html and /index.html redirect to /shop and /.
  if (/\.html$/.test(url.pathname)) {
    const clean = url.pathname.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "") || "/";
    res.writeHead(301, { ...base, Location: clean + url.search }).end();
    return;
  }

  let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
  if (path === "" || path.endsWith("/") || path.endsWith("\\")) path += "index";
  let file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403, base).end(); return; }
  if (!extname(file) && await isFile(`${file}.html`)) file += ".html";

  try {
    if (!(await isFile(file))) throw new Error("missing");
    let body = await readFile(file);
    const type = types[extname(file)] || "application/octet-stream";
    // Pages are never cached (demo state changes); assets for a day.
    const headers = { ...base, "Content-Type": type, "Cache-Control": type.startsWith("text/html") ? "no-store" : "public, max-age=86400" };
    if (/text|javascript|json|svg/.test(type) && /gzip/.test(req.headers["accept-encoding"] || "")) {
      body = gzipSync(body); headers["Content-Encoding"] = "gzip"; headers.Vary = "Accept-Encoding";
    }
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(404, { ...base, "Content-Type": types[".html"], "Cache-Control": "no-store" });
    res.end(await readFile(join(root, "404.html")));
  }
}).listen(port, host, () => console.log(`Ubeba demo on http://${host === "0.0.0.0" ? "localhost" : host}:${port}${auth ? " (password on)" : ""}`));
