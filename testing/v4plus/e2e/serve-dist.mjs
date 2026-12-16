// Tiny static server for the production web export (SPA fallback to index.html). Used by playwright.perf.config.ts.
// Usage: node testing/v4plus/e2e/serve-dist.mjs <dist-dir> <port>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const [dir, port] = [process.argv[2], Number(process.argv[3] ?? 18083)];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  for (const f of [join(dir, path), join(dir, 'index.html')]) {
    try { const body = await readFile(f); res.writeHead(200, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream' }); return res.end(body); } catch { /* try the fallback */ }
  }
  res.writeHead(404); res.end();
}).listen(port, '127.0.0.1');
