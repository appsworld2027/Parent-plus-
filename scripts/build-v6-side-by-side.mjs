#!/usr/bin/env node
// The founder's side-by-side pictures: every V6 screen, prototype left and app right, one page per subject that opens on a phone (one file each, no network needed).
// Usage: node scripts/build-v6-side-by-side.mjs [--out <folder>] [--from <folder of pictures already taken, its JSON report as report.txt>] [--app <version the pictures show>] [--checked "<result and version of the ordinary run, which compares the drawings>"]
// The pictures come from the running app through the comparisons in testing/v6 (testing/v6/gallery.ts), so they show exactly what is compared.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const out = resolve(arg('--out') ?? 'test-results/v6-side-by-side'), from = resolve(arg('--from') ?? mkdtempSync(join(tmpdir(), 'v6-gallery-')));
const TITLES = 'match|V6’s empty card|shows the V6 card|as V6 (does|counts|asks)|sees V6.s page';
const report = join(from, 'report.txt'), failed = new Set();
if (!arg('--from')) {
  spawnSync('npx', ['playwright', 'test', '-c', 'playwright.v6.config.ts', '--trace', 'off', '--fully-parallel', '--reporter=line,json', '-g', TITLES], { stdio: 'inherit', env: { ...process.env, V6_GALLERY: from, PLAYWRIGHT_JSON_OUTPUT_NAME: report } });
}
let compared = 0;
if (existsSync(report)) { const walk = (s) => { for (const x of s.suites ?? []) walk(x); for (const x of s.specs ?? []) { compared++; if (!x.ok) failed.add(`${x.file.split('/').pop()} ${x.title}`); } }; JSON.parse(readFileSync(report, 'utf8')).suites.forEach(walk); }
// Only what this run compared is claimed: with V6_GALLERY the point-by-point photographs of pixels.ts are not taken.
const ended = `${!compared ? 'The pictures were taken earlier; no test result came with them.' : `While taking these pictures ${compared} tests compared words, places, sizes and colours: ${failed.size ? `${failed.size} FAILED, see the marked screens` : 'all passed'}.`} Shades, shadows and drawings are compared point by point in the ordinary tests, not in this run${arg('--checked') ? `; their result: ${arg('--checked')}` : ''}.`;
const SUBJECTS = [['drawing', 'Drawing'], ['phonetics', 'Phonetics'], ['gym', 'Gymnastics'], ['football', 'Football']];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const all = readdirSync(from).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(from, f), 'utf8')));
if (!all.length) { console.error(`No pictures in ${from}`); process.exit(1); }
// Lighter copies, so a page opens on a phone's connection: WebP at 1.7 times the phone's own points, still sharp when enlarged. The browser makes them; no new package.
const light = new Map(), files = [...new Set(all.flatMap((x) => [x.v6, x.app]))], browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
await Promise.all(Array.from({ length: 3 }, async () => { const page = await browser.newPage(); for (let file; (file = files.pop());) light.set(file, await page.evaluate(async (src) => { const img = new Image(); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = Math.min(img.width, 660); c.height = Math.round((img.height * c.width) / img.width); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.62); }, `data:image/jpeg;base64,${readFileSync(join(from, file)).toString('base64')}`)); }));
await browser.close();
// The screens in V6's own order and with its own names.
const screens = [...readFileSync('docs/product/coach-v6/03-SCREENS.md', 'utf8').matchAll(/^### (V6-SCR-\d+) · (.+?) \(`(\w+)`\)/gm)].map(([, id, name, route]) => ({ id, name, route }));
const decisions = readFileSync('docs/product/coach-v6/05-DECISIONS.md', 'utf8');
const rows = (section) => (new RegExp(`^## ${section}\\.[\\s\\S]*?(?=^## |(?![\\s\\S]))`, 'm').exec(decisions)?.[0] ?? '').split('\n').filter((l) => /^\| /.test(l) && !/^\| (ID|Choice|---)/.test(l)).map((l) => l.split(' | ').map((c) => c.replace(/^\| | \|$/g, '').replace(/\*\*|`/g, '')));
const commit = arg('--app') ?? execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(), when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date());
const label = (title) => { const s = title.replace(/\(V6-[^)]*\)|match(es)? V6( in words, place, size and colour)?|matches( V6)?|\((drawing|phonetics|gymnastics|football)\)|\b(drawing|phonetics|gymnastics|football)\b/g, '').replace(/^[\s:,›-]+|[\s:,›-]+$/g, '').replace(/\s*[:,›]\s*$/,'').replace(/\s{2,}/g, ' ').replace(/ ([,;])/g, '$1').replace(/,\s*:?\s*,/g, ','); return s ? s[0].toUpperCase() + s.slice(1) : 'As it opens'; };
const picture = (file, alt) => `<img loading="lazy" decoding="async" alt="${esc(alt)}" src="${light.get(file)}">`;
const replaced = (x) => Boolean(x.changed && x.changed[0].length + x.changed[1].length), OWN = 'V6 prototype, with the app’s own words';
const CSS = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b1320;color:#eaf3fa;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:900px;margin:auto;padding:0 12px 60px}
header{position:sticky;top:0;z-index:2;background:#0b1320f2;border-bottom:1px solid #ffffff1f;padding:10px 12px}header div{max-width:900px;margin:auto;display:flex;gap:8px;align-items:center}select{flex:1;min-width:0;min-height:44px;font:inherit;color:inherit;background:#16283a;border:1px solid #ffffff2e;border-radius:10px;padding:0 10px}
h1{font-size:22px;margin:18px 0 4px}h2{font-size:18px;margin:34px 0 2px;scroll-margin-top:72px}h3{font-size:14px;font-weight:600;color:#cfe0ee;margin:16px 0 6px}p{margin:6px 0;color:#cfe0ee}small{color:#9fb4c6}.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0;display:grid;grid-row:span 2;grid-template-rows:subgrid;row-gap:4px}figcaption{font-size:12px;color:#9fb4c6;align-self:end}img{display:block;width:100%;border-radius:10px;border:1px solid #ffffff1f;cursor:zoom-in}
details{border:1px solid #ffffff1f;border-radius:12px;padding:0 12px;margin:10px 0}summary{min-height:44px;display:flex;align-items:center;cursor:pointer}details li{margin:6px 0}.bad{color:#f2c26b}dialog{border:0;padding:0;background:#0b1320;color:inherit;max-width:100vw;max-height:100dvh;width:min(100vw,480px)}dialog::backdrop{background:#000c}dialog img{border-radius:0;border:0;cursor:pointer}dialog p{position:sticky;top:0;margin:0;padding:12px;background:#0b1320;display:flex;justify-content:space-between;align-items:center}button{font:inherit;color:inherit;background:#16283a;border:1px solid #ffffff2e;border-radius:10px;min-height:44px;padding:0 14px}`;
const JS = `const d=document.querySelector('dialog'),big=d.querySelector('img'),who=d.querySelector('b');let pair=[],i=0;const show=()=>{big.src=pair[i].src;who.textContent=pair[i].closest('figure').querySelector('figcaption').textContent};
document.addEventListener('click',e=>{const p=e.target.closest('.pair');if(p&&e.target.tagName==='IMG'){pair=[...p.querySelectorAll('img')];i=pair.indexOf(e.target);show();d.showModal();d.scrollTop=0}else if(e.target===big){const y=d.scrollTop;i=1-i;show();d.scrollTop=y}else if(e.target===d||e.target.closest('dialog button'))d.close()});
document.querySelector('select').addEventListener('change',e=>{location.hash=e.target.value});`;
mkdirSync(out, { recursive: true });
for (const [key, name] of SUBJECTS) {
  const missing = [], menu = [], body = [];
  for (const s of screens) {
    let shown = all.filter((x) => x.route === s.route && x.subject === key), note = '';
    if (!shown.length && ['welcome', 'auth'].includes(s.route)) { shown = all.filter((x) => x.route === s.route); note = '<p><small>This screen is the same for every subject.</small></p>'; }
    if (!shown.length) { missing.push(`${s.name} (${s.id})`); continue; }
    const once = new Map(shown.map((x) => [`${x.v6}${x.app}`, x])), list = [...once.values()].sort((a, b) => Number(label(a.title) !== 'As it opens') - Number(label(b.title) !== 'As it opens') || a.title.localeCompare(b.title, 'en', { numeric: true }) || a.taken - b.taken);
    // One test may show several states (the eight Welcome slides, the Library's tabs): they are numbered in the order they were taken.
    const same = Object.groupBy(list, (x) => x.title), head = (x) => label(x.title) + (same[x.title].length > 1 ? ` · ${same[x.title].indexOf(x) + 1} of ${same[x.title].length}` : '');
    menu.push(`<option value="${s.route}">${esc(s.name)}</option>`);
    body.push(`<h2 id="${s.route}">${esc(s.name)}</h2><small>${s.id}</small>${note}${list.map((x) => `<h3>${esc(head(x))}</h3>${failed.has(`${x.spec} ${x.title}`) ? '<p class="bad">This comparison failed: the two are not the same.</p>' : ''}<div class="pair"><figure><figcaption>${replaced(x) ? OWN : 'V6 prototype'}</figcaption>${picture(x.v6, `${s.name}, V6 prototype`)}</figure><figure><figcaption>App</figcaption>${picture(x.app, `${s.name}, app`)}</figure></div>${replaced(x) ? `<details><summary>What V6 itself says here</summary><p><b>V6 says:</b> ${esc(x.changed[0].join(' · ') || 'nothing')}</p><p><b>In the picture instead:</b> ${esc(x.changed[1].join(' · ') || 'nothing')}</p></details>` : ''}`).join('')}`);
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Coach Plus V6 beside the app: ${name}</title><style>${CSS}</style></head><body><header><div><select aria-label="Go to a screen"><option value="top">${name}: choose a screen</option>${menu.join('')}</select></div></header><main id="top">
<h1>Coach Plus V6 beside the app: ${name}</h1><p>Left is the prototype, right is the app. Tap a picture to enlarge it; tap it again to switch between the two in the same place.</p><p>Where it says “${OWN}”, V6’s sample words, lessons or numbers were first replaced by the app’s, so that only the look is compared: you decided on 23 December that lessons and values come from the app’s own data. V6’s own words are under those pictures.</p><p>Two differences are meant to be there: the app draws its own real QR code where V6 has a sample pattern, and it leaves out V6’s line “Prototype: nothing is saved or sent”, because the app does save and send.</p><p><small>App version ${commit}, ${when} (India). ${esc(ended)} Fictional children and coaches only. The prototype's review tags and the phone's clock row are hidden.</small></p>
<details><summary>Recorded differences from V6 (${rows(5).length + rows(6).length})</summary><p><b>Faults of V6 that are not copied</b></p><ul>${rows(5).map((r) => `<li>${esc(r[2] ?? '')} <small>${esc(r[0])}</small></li>`).join('')}</ul><p><b>Choices where V6 gives no answer</b></p><ul>${rows(6).map((r) => `<li>${esc(r[0])}. <small>${esc(r[1] ?? '')}</small></li>`).join('')}</ul></details>
${missing.length ? `<p class="bad">No picture of: ${esc(missing.join(', '))}.</p>` : `<p>All ${screens.length} screens are here.</p>`}${body.join('')}</main><dialog><p><b></b><button>Close</button></p><img alt="Enlarged picture"></dialog><script>${JS}</script></body></html>`;
  const file = join(out, `coach-plus-v6-${name.toLowerCase()}.html`); writeFileSync(file, html);
  console.log(`${file}  ${(html.length / 1e6).toFixed(1)} MB  ${body.length} of ${screens.length} screens${missing.length ? `  missing: ${missing.join(', ')}` : ''}`);
}
if (!existsSync(out)) process.exit(1);
