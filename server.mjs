// Zero-dependency static server for booth use (no internet needed).
//   node server.mjs            -> http://127.0.0.1:5179/  (game)  and  /board.html (second screen)
import process from "node:process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "web");
const PORT = Number(process.env.PORT) || 5179;
const HOST = process.env.HOST || "127.0.0.1";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".ico": "image/x-icon" };

export function resolvePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  const p = normalize(join(ROOT, clean.endsWith("/") ? clean + "index.html" : clean));
  return p === ROOT || p.startsWith(ROOT + sep) ? p : null; // refuse anything outside web/
}

export const server = createServer(async (req, res) => {
  const p = resolvePath(req.url || "/");
  if (!p) { res.writeHead(403).end("forbidden"); return; }
  try {
    const body = await readFile(p);
    res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("not found");
  }
});

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  server.listen(PORT, HOST, () => {
    console.log(`Skyline Reflex: game  http://${HOST}:${PORT}/`);
    console.log(`                board http://${HOST}:${PORT}/board.html`);
  });
}
