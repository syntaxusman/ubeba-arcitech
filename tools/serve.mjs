// Tiny static server for site/ with a real 404 page. No dependencies.
//   node tools/serve.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const root = resolve(import.meta.dirname, "..", "site");
const port = Number(process.argv[2] || process.env.PORT || 8080);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json",
};

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
  if (path === "" || path.endsWith("/") || path.endsWith("\\")) path += "index.html";
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  const headers = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };
  try {
    if (!(await stat(file)).isFile()) throw new Error();
    let body = await readFile(file);
    const type = types[extname(file)] || "application/octet-stream";
    if (/text|javascript|json|svg/.test(type) && /gzip/.test(req.headers["accept-encoding"] || "")) {
      body = gzipSync(body); headers["Content-Encoding"] = "gzip"; headers.Vary = "Accept-Encoding";
    }
    res.writeHead(200, { ...headers, "Content-Type": type });
    res.end(body);
  } catch {
    res.writeHead(404, { ...headers, "Content-Type": types[".html"] });
    res.end(await readFile(join(root, "404.html")));
  }
}).listen(port, "127.0.0.1", () => console.log(`Ubeba demo on http://localhost:${port}`));
