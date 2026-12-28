#!/usr/bin/env node
// The founder's side-by-side pictures: all V6 screens and every state of the two sheets of V6.6, prototype left and app right, one page per subject that opens on a phone (one file each, no network needed).
// Usage: node scripts/build-v6-side-by-side.mjs [--subject drawing|phonetics|gymnastics|football] [--workers 2] [--out <folder>] [--from <folder of pictures already taken, its JSON report as report.txt>] [--app <version the pictures show>] [--checked "<result and version of the ordinary run, which compares the drawings>"]
// The pictures come from the running app through the comparisons in testing/v6 (testing/v6/gallery.ts), so they show exactly what is compared. The sheets are among them. A few pairs are only looked at (the end of testing/v6/gallery.states.ts), and say so. A page stays under 15 MB. A state the app does not have yet stands there with the prototype's picture (testing/v6/gallery.states.ts) and "Not built yet".
// Again on a later commit: the same line. A new comparison comes in by itself; its state is recognised by its words, or by the row its title names (V6-SHT-14).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { LIGHT, SCREEN_STATES, TITLES, builtRows, freePort, latest, lighter, pickState, readScreens, replacedWords, sameWords, sheetStates, specsFor, tally } from './v6-side-by-side-states.mjs';

const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const out = resolve(arg('--out') ?? 'test-results/v6-side-by-side'), from = resolve(arg('--from') ?? mkdtempSync(join(tmpdir(), 'v6-gallery-')));
// The browser that is already on our machines, unless another one is named.
if (existsSync('/opt/pw-browsers/chromium')) process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??= '/opt/pw-browsers/chromium';
const NAMES = [['drawing', 'Drawing'], ['phonetics', 'Phonetics'], ['gym', 'Gymnastics'], ['football', 'Football']], SUBJECTS = arg('--subject') ? NAMES.filter(([, n]) => n.toLowerCase() === arg('--subject')) : NAMES;
if (!SUBJECTS.length) { console.error(`--subject is one of: ${NAMES.map(([, n]) => n.toLowerCase()).join(', ')}`); process.exit(1); }
const report = join(from, 'report.txt'), failed = new Set(), noPicture = [];
if (!arg('--from')) {
  const port = await freePort(18082), others = NAMES.filter((n) => !SUBJECTS.includes(n)).map(([k]) => k).join('|');
  const news = specsFor(readdirSync('testing/v6').filter((f) => f.endsWith('.spec.ts')).map((f) => [f, readFileSync(join('testing/v6', f), 'utf8')])).map((f) => f.replaceAll('.', '\\.'));
  console.log(`The pictures go to ${from}; the app runs on port ${port}. What Playwright says: ${join(from, 'playwright.log')}`); mkdirSync(from, { recursive: true });
  const log = join(from, 'playwright.log'), said = openSync(log, 'w');
  spawnSync('npx', ['playwright', 'test', '-c', 'playwright.v6.config.ts', '--trace', 'off', '--retries', '2', '--workers', arg('--workers') ?? '2', '--reporter=dot,json', '-g', [TITLES, 'prototype picture', ...news].join('|'), ...(others ? ['--grep-invert', others] : [])],
    { stdio: ['ignore', said, said], env: { ...process.env, V6_GALLERY: from, V6_PORT: String(port), PLAYWRIGHT_JSON_OUTPUT_NAME: report } });
  if (!existsSync(report)) { console.error(`The comparisons did not run:\n${readFileSync(log, 'utf8').slice(-2000)}`); process.exit(1); }
}
if (existsSync(report)) { const walk = (s) => { for (const x of s.suites ?? []) walk(x); for (const x of s.specs ?? []) if (!x.ok) (x.file.endsWith('gallery.states.ts') ? noPicture : { push: (t) => failed.add(t) }).push(`${x.file.split('/').pop()} ${x.title}`); }; JSON.parse(readFileSync(report, 'utf8')).suites.forEach(walk); }
// Only what this run compared is claimed: with V6_GALLERY the point-by-point photographs of pixels.ts are not taken.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kept = readdirSync(from).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(from, f), 'utf8'))).filter((x) => SUBJECTS.some(([k]) => k === x.subject) || ['welcome', 'auth'].includes(x.route));
const drawn = kept.filter((x) => x.state), all = latest(kept.filter((x) => !x.state));
if (!all.length && !drawn.length) { console.error(`No pictures in ${from}`); process.exit(1); }
// Lighter copies, so a page opens on a phone's connection: WebP, made by the browser; no new package. Every page starts with the best ones; one that would weigh more than 15 MB is drawn again with the next step of LIGHT.
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), copies = new Map();
async function lighten(names, step) {
  const files = [...new Set(names)].filter((f) => !copies.has(`${step} ${f}`));
  await Promise.all(Array.from({ length: 3 }, async () => { const page = await browser.newPage(); for (let file; (file = files.pop());) copies.set(`${step} ${file}`, await page.evaluate(async ([src, width, quality]) => { const img = new Image(); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = Math.min(img.width, width); c.height = Math.round((img.height * c.width) / img.width); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/webp', quality); }, [`data:image/jpeg;base64,${readFileSync(join(from, file)).toString('base64')}`, LIGHT[step].width, LIGHT[step].quality])); await page.close(); }));
}
let step = 0; // how light the pictures of the page being drawn are
const doc = readFileSync('docs/product/coach-v6/03-SCREENS.md', 'utf8'), screens = readScreens(doc), sheets = sheetStates(doc);
const listed = new Set(JSON.parse(readFileSync('testing/v6/not-yet-v66.json', 'utf8')).map((l) => l.route)), ready = builtRows(readFileSync('docs/product/coach-v6/TRACE.csv', 'utf8'));
// Which state each comparison shows, for every subject: a state compared for one subject only is built, and says so on the other pages.
const withWords = (list, subject, part) => list.map((s) => ({ ...s, words: drawn.find((d) => d.state === s.id && d.subject === subject)?.[part] ?? [], held: drawn.find((d) => d.state === s.id && d.subject === subject)?.held }));
for (const x of all) x.at = x.sheet?.length ? pickState({ title: x.title, words: x.sheet, held: x.held }, withWords(sheets, x.subject, 'sheet')) : x.version === 'V6.6' ? pickState({ title: '', words: x.words }, withWords(SCREEN_STATES.filter((s) => s.route === x.route), x.subject, 'words')) : undefined;
const stateOf = (x) => drawn.find((d) => d.state === x.at && d.subject === x.subject); for (const x of all) x.changed = replacedWords(x, stateOf(x));
const decisions = readFileSync('docs/product/coach-v6/05-DECISIONS.md', 'utf8');
const rows = (section) => (new RegExp(`^## ${section}\\.[\\s\\S]*?(?=^## |(?![\\s\\S]))`, 'm').exec(decisions)?.[0] ?? '').split('\n').filter((l) => /^\| /.test(l) && !/^\| (ID|Choice|---)/.test(l)).map((l) => l.split(' | ').map((c) => c.replace(/^\| | \|$/g, '').replace(/\*\*|`/g, '')));
const commit = arg('--app') ?? execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(), when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date());
const label = (title) => { const s = title.replace(/\(V6-[^)]*\)|match(es)? V6(\.\d)?( in words, place, size and colour)?|matches( V6(\.\d)?)?|V6-SHT-\d+|\((drawing|phonetics|gymnastics|gym|football)\)|\b(drawing|phonetics|gymnastics|gym|football)\b/g, '').replace(/^[\s:,›-]+|[\s:,›-]+$/g, '').replace(/\s*[:,›]\s*$/,'').replace(/\s{2,}/g, ' ').replace(/ ([,;])/g, '$1').replace(/,\s*:?\s*,/g, ','); return s ? s[0].toUpperCase() + s.slice(1) : 'As it opens'; };
const picture = (file, alt) => `<img loading="lazy" decoding="async" alt="${esc(alt)}" src="${copies.get(`${step} ${file}`)}">`;
const replaced = (x) => Boolean(x.changed && x.changed[0].length + x.changed[1].length), OWN = 'V6 prototype, with the app’s own words';
const CSS = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b1320;color:#eaf3fa;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:900px;margin:auto;padding:0 12px 60px}
header{position:sticky;top:0;z-index:2;background:#0b1320f2;border-bottom:1px solid #ffffff1f;padding:10px 12px}header div{max-width:900px;margin:auto;display:flex;gap:8px;align-items:center}select{flex:1;min-width:0;min-height:44px;font:inherit;color:inherit;background:#16283a;border:1px solid #ffffff2e;border-radius:10px;padding:0 10px}
h1{font-size:22px;margin:18px 0 4px}h2{font-size:18px;margin:34px 0 2px;scroll-margin-top:72px}h3{font-size:14px;font-weight:600;color:#cfe0ee;margin:16px 0 6px}p{margin:6px 0;color:#cfe0ee}small{color:#9fb4c6}.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0;display:grid;grid-row:span 2;grid-template-rows:subgrid;row-gap:4px}figcaption{font-size:12px;color:#9fb4c6;align-self:end}img{display:block;width:100%;border-radius:10px;border:1px solid #ffffff1f;cursor:zoom-in}
figure .none{border:1px dashed #ffffff3d;border-radius:10px;padding:14px 10px;color:#cfe0ee;font-size:13px;align-self:start}code{font-size:12px;overflow-wrap:anywhere}details{border:1px solid #ffffff1f;border-radius:12px;padding:0 12px;margin:10px 0}summary{min-height:44px;display:flex;align-items:center;cursor:pointer}details li{margin:6px 0}.bad{color:#f2c26b}dialog{border:0;padding:0;background:#0b1320;color:inherit;max-width:100vw;max-height:100dvh;width:min(100vw,480px)}dialog::backdrop{background:#000c}dialog img{border-radius:0;border:0;cursor:pointer}dialog p{position:sticky;top:0;margin:0;padding:12px;background:#0b1320;display:flex;justify-content:space-between;align-items:center}button{font:inherit;color:inherit;background:#16283a;border:1px solid #ffffff2e;border-radius:10px;min-height:44px;padding:0 14px}`;
const JS = `const d=document.querySelector('dialog'),big=d.querySelector('img'),who=d.querySelector('b');let pair=[],i=0;const show=()=>{big.src=pair[i].src;who.textContent=pair[i].closest('figure').querySelector('figcaption').textContent};
document.addEventListener('click',e=>{const p=e.target.closest('.pair');if(p&&e.target.tagName==='IMG'){pair=[...p.querySelectorAll('img')];i=pair.indexOf(e.target);show();d.showModal();d.scrollTop=0}else if(e.target===big){const y=d.scrollTop;i=1-i;show();d.scrollTop=y}else if(e.target===d||e.target.closest('dialog button'))d.close()});
document.querySelector('select').addEventListener('change',e=>{location.hash=e.target.value});`;
const pair = (x, name) => `${x.looked ? '<p class="bad">Only looked at, not measured.</p>' : ''}${failed.has(`${x.spec} ${x.title}`) ? `<p class="bad">Different. This comparison failed${x.differences?.length ? `; ${x.differences.length} found, the first: ${esc(x.differences.slice(0, 5).join(' · '))}` : ''}.</p>` : ''}<div class="pair"><figure><figcaption>${replaced(x) || (x.sheet?.length && !x.at) ? OWN : 'V6 prototype'}${x.version === 'V6.5' && listed.has(x.route) ? ' (V6.5)' : ''}</figcaption>${picture(x.v6, `${name}, V6 prototype`)}</figure><figure><figcaption>App</figcaption>${picture(x.app, `${name}, app`)}</figure></div>${replaced(x) ? `<details><summary>What V6 itself says here</summary><p><b>V6 says:</b> ${esc(x.changed[0].join(' · ') || 'nothing')}</p><p><b>In the picture instead:</b> ${esc(x.changed[1].join(' · ') || 'nothing')}</p></details>` : ''}`;
/** A state without a comparison for this subject: V6.6's picture, and why there is nothing beside it. */
const alone = (s, subject, name, built) => { const d = drawn.find((x) => x.state === s.id && x.subject === subject), where = all.find((x) => x.at === s.id && x.subject !== subject), why = where ? `Built. Compared for ${NAMES.find(([k]) => k === where.subject)[1]}.` : built ? 'Not compared in this state yet.' : 'Not built yet.';
  return `<div class="pair"><figure><figcaption>V6.6 prototype</figcaption>${d ? picture(d.v6, `${name}, V6.6 prototype`) : '<div class="none">The prototype’s picture could not be taken.</div>'}</figure><figure><figcaption>App</figcaption><div class="none">${why}</div></figure></div>`; };
const how = (s) => `<details><summary>How to reach it in the prototype</summary><p><code>${esc(s.line)}</code></p></details>`;
mkdirSync(out, { recursive: true });
const total = { comparisons: 0, looked: 0, different: 0 };
for (const [key, name] of SUBJECTS) for (step = 0; ;) { // once, and again with lighter pictures while the page is too heavy
  const pictures = [...all.filter((x) => x.subject === key || ['welcome', 'auth'].includes(x.route)).flatMap((x) => [x.v6, x.app]), ...drawn.filter((x) => x.subject === key).map((x) => x.v6)]; await lighten(pictures, step);
  const missing = [], menu = [], body = [], mine = all.filter((x) => x.subject === key), counted = tally(mine, failed), open = { screens: [], sheets: [], states: 0 };
  for (const s of screens) {
    let shown = mine.filter((x) => x.route === s.route && !x.sheet?.length), note = '';
    if (!shown.length && ['welcome', 'auth'].includes(s.route)) { shown = all.filter((x) => x.route === s.route); note = '<p><small>This screen is the same for every subject.</small></p>'; }
    const built = !listed.has(s.route) && ready.has(s.id), rest = SCREEN_STATES.filter((t) => t.route === s.route && !shown.some((x) => x.at === t.id || (x.at && sameWords(stateOf({ at: t.id, subject: key })?.words ?? [], stateOf(x)?.words ?? []))));
    if (!shown.length && !rest.length) { missing.push(`${s.name} (${s.id})`); continue; }
    if (!built && !shown.some((x) => x.version === 'V6.6')) { open.screens.push(s.name); if (shown.length) note += '<p class="bad">The app still shows V6.5 here, compared with V6.5. What V6.6 changes is not built yet; it stands below.</p>'; }
    if (built) open.states += rest.length;
    const once = new Map(shown.map((x) => [`${x.v6}${x.app}`, x])), list = [...once.values()].sort((a, b) => Number(label(a.title) !== 'As it opens') - Number(label(b.title) !== 'As it opens') || a.title.localeCompare(b.title, 'en', { numeric: true }) || a.taken - b.taken);
    // One test may show several states (the eight Welcome slides, the Library's tabs): they are numbered in the order they were taken.
    const same = Object.groupBy(list, (x) => x.title), head = (x) => label(x.title) + (same[x.title].length > 1 ? ` · ${same[x.title].indexOf(x) + 1} of ${same[x.title].length}` : '');
    menu.push(`<option value="${s.route}">${esc(s.name)}</option>`);
    body.push(`<h2 id="${s.route}">${esc(s.name)}</h2><small>${s.id}</small>${note}${list.map((x) => `<h3>${esc(head(x))}</h3>${pair(x, s.name)}`).join('')}${rest.map((t) => `<h3>V6.6: ${esc(t.label)}</h3>${alone(t, key, s.name, built)}${how(t)}`).join('')}`);
  }
  const onScreens = body.length;
  for (const sheet of ['Record anything', 'Class review']) {
    const id = sheet.toLowerCase().replaceAll(' ', '-'), rows = sheets.filter((s) => s.sheet === sheet); menu.push(`<option value="${id}">Sheet: ${sheet}</option>`);
    body.push(`<h2 id="${id}">${sheet}</h2><small>The sheet, its ${rows.length} states, ${rows[0].id} to ${rows.at(-1).id}</small>${rows.map((s) => { const got = [...new Map(mine.filter((x) => x.at === s.id).map((x) => [`${x.v6}${x.app}`, x])).values()], built = ready.has(s.id);
      if (!got.length && !all.some((x) => x.at === s.id) && !built) open.sheets.push(s.id); return `<h3>${esc(s.label)} <small>${s.id}</small></h3>${got.length ? got.map((x) => pair(x, s.label)).join('') : alone(s, key, s.label, built)}${how(s)}`; }).join('')}`);
  }
  const strange = mine.filter((x) => x.sheet?.length && !x.at); if (strange.length) { menu.push('<option value="more">Sheets: more</option>'); body.push(`<h2 id="more">Sheets: more</h2><p>Comparisons with a sheet open that belong to none of the 45 states above.</p>${strange.map((x) => `<h3>${esc(label(x.title))}</h3>${pair(x, 'Sheet')}`).join('')}`); }
  const count = `${counted.comparisons} comparisons, ${counted.different} different${counted.looked ? `; ${counted.looked} more pair${counted.looked > 1 ? 's' : ''} only looked at` : ''}`, wait = `Not built yet: ${open.screens.length} of ${screens.length} screens, ${open.sheets.length} of ${sheets.length} states of the two sheets.`;
  const ended = `Compared: words, places, sizes and colours. Shades, shadows and drawings are compared point by point in the ordinary tests, not in this run${arg('--checked') ? `; their result: ${arg('--checked')}` : ''}.${counted.stopped.length ? ` ${counted.stopped.length} tests failed without a picture for this page; they are named at the end.` : ''}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Coach Plus V6.6 beside the app: ${name}</title><style>${CSS}</style></head><body><header><div><select aria-label="Go to a screen"><option value="top">${name}: choose a screen</option>${menu.join('')}</select></div></header><main id="top">
<h1>Coach Plus V6.6 beside the app: ${name}</h1><p><b>${count}.</b> ${wait}</p>${open.screens.length ? `<details><summary>Screens that wait for V6.6 (${open.screens.length})</summary><p>${esc(open.screens.join(', '))}</p></details>` : ''}<p>Left is the prototype, right is the app. Tap a picture to enlarge it; tap it again to switch between the two in the same place.</p><p>Where it says “${OWN}”, V6’s sample words, lessons or numbers were first replaced by the app’s, so that only the look is compared: you decided on 23 December that lessons and values come from the app’s own data. V6’s own words are under those pictures.</p><p>Two differences are meant to be there: the app draws its own real QR code where V6 has a sample pattern, and it leaves out V6’s line “Prototype: nothing is saved or sent”, because the app does save and send.</p><p><small>App version ${commit}, ${when} (India). ${esc(ended)} Fictional children and coaches only. The prototype's review tags and the phone's clock row are hidden.</small></p>
<details><summary>Recorded differences from V6 (${rows(5).length + rows(6).length})</summary><p><b>Faults of V6 that are not copied</b></p><ul>${rows(5).map((r) => `<li>${esc(r[2] ?? '')} <small>${esc(r[0])}</small></li>`).join('')}</ul><p><b>Choices where V6 gives no answer</b></p><ul>${rows(6).map((r) => `<li>${esc(r[0])}. <small>${esc(r[1] ?? '')}</small></li>`).join('')}</ul></details>
${missing.length ? `<p class="bad">No picture of: ${esc(missing.join(', '))}.</p>` : `<p>All ${screens.length} screens are here.</p>`}${body.join('')}${counted.stopped.length ? `<h2 id="stopped">Failed without a picture</h2><ul>${counted.stopped.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</main><dialog><p><b></b><button>Close</button></p><img alt="Enlarged picture"></dialog><script>${JS}</script></body></html>`;
  const heavy = lighter(Buffer.byteLength(html), step); if (heavy) { step = heavy; continue; }
  total.comparisons += counted.comparisons; total.looked += counted.looked; total.different += counted.different;
  const file = join(out, `coach-plus-v6-${name.toLowerCase()}.html`); writeFileSync(file, html);
  console.log(`${file}  ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB  ${onScreens} of ${screens.length} screens  ${count}  ${wait}${open.states ? `  ${open.states} built states not compared` : ''}${strange.length ? `  ${strange.length} sheets of no known state` : ''}${missing.length ? `  no picture: ${missing.join(', ')}` : ''}${step ? `  pictures lighter by ${step}` : ''}`); break;
}
await browser.close();
console.log(`TOTAL ${total.comparisons} comparisons, ${total.different} different, ${total.looked} pairs only looked at, ${tally(all, failed).stopped.length} tests failed without a picture`);
for (const t of [...failed, ...noPicture].slice(0, 40)) console.log(`FAILED ${t}`);
console.log(`The pages again without the browser tests: node scripts/build-v6-side-by-side.mjs --from ${from} --app ${commit} --out ${out}`);
