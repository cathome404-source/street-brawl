// ALLEY KINGS — local dev server. Serves game/ at http://localhost:8080.
// Node 22, standard library only. No network requests from the game itself.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const PORT = 8080;
const GAME_DIR = resolve(import.meta.dirname, "game");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "");
  const filePath = resolve(join(GAME_DIR, normalize(relPath)));

  if (!filePath.startsWith(GAME_DIR) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found\n");
    return;
  }

  res.writeHead(200, { "content-type": MIME[extname(filePath)] ?? "application/octet-stream" });
  res.end(readFileSync(filePath));
});

server.listen(PORT, () => {
  console.log(`ALLEY KINGS serving game/ at http://localhost:${PORT}`);
});
