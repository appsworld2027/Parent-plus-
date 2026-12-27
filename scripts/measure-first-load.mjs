// QA-DEF-1101: what a person downloads, and how long they wait, before the first screen can be used. Run on a production web export:
//   npx expo export --platform web --output-dir /tmp/web && node scripts/measure-first-load.mjs /tmp/web
// It serves the files compressed (gzip) with the rules of vercel.json, and opens the coach's sign-in, the parent's sign-in and a coach's public page, each alone in a new browser.
// Nothing leaves the machine: the hosted service is answered here, with fictional data.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
const PACKED = new Set(['.html', '.js', '.json', '.css', '.ttf', '.ico']);
export async function serve(dir) {
  const kept = new Map(), server = createServer((req, res) => {
    let file = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(dir) || !existsSync(file) || statSync(file).isDirectory()) { if (/^\/(_expo|assets)\//.test(req.url)) { res.writeHead(404).end(); return; } file = join(dir, 'index.html'); }
    const kind = extname(file), packed = PACKED.has(kind);
    if (!kept.has(file)) kept.set(file, packed ? gzipSync(readFileSync(file), { level: 9 }) : readFileSync(file));
    const body = kept.get(file); res.writeHead(200, { 'Content-Type': TYPES[kind] ?? 'application/octet-stream', 'Content-Length': body.length, ...(packed && { 'Content-Encoding': 'gzip' }) }); res.end(body);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
const PAGE = { public_coach_page_v2: { coach_name: 'Ananya', activity: 'Drawing & Art', about: '', age_group: '5 – 12 years', area: 'Example Town', price_note: '', experience: '', qualifications: '', philosophy: '', teaching_modes: ['offline'], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: null, timings: [{ label: 'Beginners', day: 'Mon', time: '16:00', minutes: 60, seats: null }] },
  v6_page_extra: { name: 'Ananya', subject: 'drawing', gender: 'F', look: {}, classes: [] }, get_shared_coach_faq_by_ref: {}, record_page_event_by_ref: true };
const email = p => p.locator('input[autocomplete="email"]').first();
export const PEOPLE = {
  coach: { path: '/', ready: async p => { await p.getByTestId('v6-welcome').waitFor(); const welcome = await p.evaluate(() => performance.now()); await p.getByRole('button', { name: 'I already have an account', exact: true }).click(); await email(p).waitFor(); return welcome; } },
  parent: { path: '/parent', ready: async p => { await email(p).waitFor(); } },
  visitor: { path: `/c/${'a1'.repeat(32)}`, ready: async p => { await p.getByText('About the programme').first().waitFor(); } },
};
export const LINES = { slow: { latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 }, '4g': { latency: 165, downloadThroughput: 1_125_000, uploadThroughput: 190_000 } };
export async function measure(browser, url, who, line) {
  const context = await browser.newContext({ viewport: { width: 390, height: 812 } }); context.setDefaultTimeout(90_000); const page = await context.newPage(), cdp = await context.newCDPSession(page), files = new Map(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await context.route(u => u.hostname.endsWith('.supabase.co'), async r => { await new Promise(d => setTimeout(d, LINES[line].latency)); await r.fulfill({ json: PAGE[new URL(r.request().url()).pathname.split('/').pop()] ?? [], headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); });
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, ...LINES[line] });
  const names = new Map(); cdp.on('Network.responseReceived', e => names.set(e.requestId, new URL(e.response.url).pathname)); cdp.on('Network.loadingFinished', e => { if (names.has(e.requestId)) files.set(names.get(e.requestId), e.encodedDataLength); });
  try {
    await page.goto(url + PEOPLE[who].path, { waitUntil: 'commit' });
    await PEOPLE[who].ready(page); const usable = await page.evaluate(() => performance.now());
    const got = [...files], sum = test => Math.round(got.filter(([n]) => test.test(n)).reduce((a, [, n]) => a + n, 0) / 1000);
    return { who, line, usable: +(usable / 1000).toFixed(1), js: sum(/\.js$/), fonts: sum(/\.ttf$/), pictures: sum(/\.(jpg|png|webp)$/), all: sum(/./), files: got.map(([n, s]) => `${Math.round(s / 1000)} ${n.split('/').pop()}`), errors };
  } finally { await context.close(); }
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const dir = resolve(process.argv[2] ?? 'dist'), detail = process.argv.includes('--files'), site = await serve(dir), browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
  try {
    // The three people of one line side by side; the lines after each other.
    for (const line of Object.keys(LINES)) for (const r of await Promise.all(Object.keys(PEOPLE).map(who => measure(browser, site.url, who, line)))) { const { files, errors, ...row } = r; console.log(JSON.stringify(row)); if (detail) console.log('   ' + files.join('\n   ')); if (errors.length) console.log('   ERRORS', errors); }
  } finally { await browser.close(); site.close(); }
}
