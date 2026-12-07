// Usage: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=... node capture.mjs  (from repo root). Builds the harness, then shoots app and prototype screens at 412x915.
import { build } from 'vite';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../../..');
const require = createRequire(path.join(root, 'package.json')), { chromium } = require('playwright');
const out = path.join(here, 'harness', 'dist');
await build({ root: path.join(here, 'harness'), logLevel: 'error', base: './', resolve: { alias: [
  { find: /^react-native$/, replacement: 'react-native-web' }, { find: /^expo-font$/, replacement: path.join(here, 'harness/expo-font-stub.ts') },
  { find: /^(\.\.\/)+auth\/client$/, replacement: path.join(here, 'harness/stub-client.ts') }], extensions: ['.web.tsx', '.web.ts', '.tsx', '.ts', '.js'] },
  define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' }, build: { outDir: out, emptyOutDir: true } });
const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, browser = await chromium.launch(exe ? { executablePath: exe } : {});
const page = await browser.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });
import http from 'node:http'; import fs0 from 'node:fs';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => { const f = path.join(out, decodeURIComponent(new URL(req.url, 'http://x').pathname)); const file = f.endsWith('/') ? path.join(f, 'index.html') : f;
  if (!file.startsWith(out) || !fs0.existsSync(file)) { res.statusCode = 404; res.end(); return; } res.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream'); res.end(fs0.readFileSync(file)); }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r)); const port = server.address().port; // module scripts do not load from file://, so serve the built harness locally
const app = (v, role) => `http://127.0.0.1:${port}/index.html?view=${v}${role ? `&role=${role}` : ''}`;
for (const [name, v, role] of [['app-staff-owner', 'staff', 'owner'], ['app-staff-admin', 'staff', 'admin'], ['app-staff-coach-hidden', 'staff', 'coach'], ['app-rental-end', 'rental'], ['app-my-week-warnings', 'week']]) {
  await page.goto(app(v, role)); await page.waitForTimeout(400); await page.screenshot({ path: path.join(here, `${name}.png`), fullPage: true });
}
// The prototype keeps its state inside a closure; a throwaway copy (not committed) exposes it so we can open a view as a given role. The original file is untouched.
import fs from 'node:fs'; import os from 'node:os';
const src = fs.readFileSync(path.join(root, 'docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html'), 'utf8');
const marker = "S=fresh();S.session=true;S.view='journeys';draw();\n})();";
if (!src.includes(marker)) throw new Error('prototype end marker not found');
const tmp = path.join(os.tmpdir(), 'v4-proto-capture.html'); fs.writeFileSync(tmp, src.replace(marker, "S=fresh();S.session=true;S.view='journeys';draw();window.__p={S:()=>S,nav,draw};\n})();"));
const proto = pathToFileURL(tmp).href;
for (const [name, role, view] of [['prototype-staff-owner', 'Owner', 'staff'], ['prototype-staff-admin', 'Admin', 'staff'], ['prototype-staff-coach', 'Coach', 'staff'], ['prototype-my-week', 'Owner', 'myweek']]) {
  await page.goto(proto); await page.waitForTimeout(300);
  await page.evaluate(([r, v]) => { const p = window.__p, S = p.S(); S.session = true; S.role = r; p.nav(v); p.draw(); }, [role, view]); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(here, `${name}.png`) }); // phone frame only (first screen), not the prototype's side panel
}
await browser.close(); server.close(); console.log('done');
