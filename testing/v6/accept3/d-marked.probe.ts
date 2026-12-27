// P303, rules 41, 48 and 47: a made-up published wording (answered by page.route, never written to the database) puts ¤ behind every line of the library.
// The app is then walked by its own buttons. Words on a screen without ¤, which are neither the coach's data nor a course's content, are words of the screen itself.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { test, type Page } from '@playwright/test';
import { check, into, make, OUT, phone, shot } from './kit';
const D = 'src/library/data/copy/', json = (f: string) => JSON.parse(readFileSync(D + f, 'utf8')), copy: Record<string, string> = {}, M = '¤';
for (const f of ['app.en.json', ...readdirSync(D + 'lanes').map(x => 'lanes/' + x)]) for (const [k, v] of Object.entries<string>(json(f))) if (typeof v === 'string') copy[`app|${k}`] = v + M;
for (const [s, by] of Object.entries<any>(json('tones.en.json'))) for (const t in by) copy[`tone|${s}|${t}`] = by[t][0] + M;
for (const f of readdirSync(D + 'themes')) for (const [th, by] of Object.entries<any>(json('themes/' + f))) for (const t in by) for (const s in by[t]) copy[`theme|${s}|${th}|${t}`] = by[t][s][0] + M;
const course = readdirSync('src/curriculum/packs').filter(f => f.endsWith('.ts')).map(f => readFileSync('src/curriculum/packs/' + f, 'utf8')).join('\n') + readdirSync('src/library/data').filter(f => f.endsWith('.json')).map(f => readFileSync('src/library/data/' + f, 'utf8')).join('\n');
const NEVER = /sign out|delete|log ?out|remove|continue with|export|back up|download|unpublish|call |whatsapp$/i, SECONDS = Number(process.env.A3_SECONDS ?? 75);
const found = new Map<string, string>(), pages = new Map<string, string>(); let makeup = 0;
const read = (p: Page) => p.evaluate(() => { const out: string[] = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const e = n.parentElement!; if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TITLE'].includes(e.tagName) || !e.getClientRects().length) continue; const block = e.closest('[dir=auto]:not([dir=auto] [dir=auto])') ?? e; out.push((block.textContent ?? '').trim()); }
  document.querySelectorAll('[aria-label],[placeholder]').forEach(e => { if (e.getClientRects().length) for (const a of ['aria-label', 'placeholder']) { const v = e.getAttribute(a); if (v) out.push(`[${a}] ${v}`); } });
  return { at: document.querySelector('[data-testid^=v6-]')?.getAttribute('data-testid') ?? '-', all: [...new Set(out)] }; });
async function walk(p: Page, who: string, start: string[]) {
  const until = Date.now() + SECONDS * 1000, done = new Set<string>();
  const look = async (path: string[]) => { await p.waitForTimeout(350); const r = await read(p), sig = `${r.at}|${r.all.filter(x => !/\d/.test(x)).slice(0, 14).join('|')}`; if (/make-?up/i.test(r.all.join(' '))) makeup++;
    if (!pages.has(sig)) { pages.set(sig, path.join(' > ')); for (const x of r.all) if (/\p{L}{3}/u.test(x) && !x.includes(M) && !course.includes(x.replace(/^\[[a-z-]+\] /, '')) && !found.has(x)) found.set(x, `${who} ${r.at} ${path.join(' > ')}`); } return sig; };
  const go = async (path: string[]) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 20000 }); await p.waitForTimeout(400); for (const s of path) { const all = p.locator('button,[role=button],[role=tab]'), i = (await all.evaluateAll(l => l.map(e => (e.getClientRects().length ? e.getAttribute('aria-label') || (e.textContent ?? '').trim() : '')))).indexOf(s); if (i < 0) throw new Error('gone'); await all.nth(i).click({ timeout: 1500 }); await p.waitForTimeout(350); } };
  // Depth first, with the browser's Back; the whole path is walked again only when Back did not lead to the page before.
  let left = 0; const names = () => p.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=tab]')].map(e => (e.getClientRects().length ? e.getAttribute('aria-label') || (e.textContent ?? '').trim() : '')));
  const visit = async (path: string[]): Promise<void> => { const sig = await look(path); if (done.has(sig) || path.length > start.length + 3) return; done.add(sig); const here = (await read(p)).at;
    for (const n of new Set(await names())) { if (!n || n.length > 120 || NEVER.test(n) || /^(🏠|📅|👥|💬)|Back¤?$/.test(n) || path.includes(n) || done.has(`${here}>${n}`)) continue; if (Date.now() > until) { left++; continue; } done.add(`${here}>${n}`);
      const at = (await names()).indexOf(n); if (at < 0) continue; const url = p.url(), before = (await read(p)).all.join('|'); try { await p.locator('button,[role=button],[role=tab]').nth(at).click({ timeout: 1200 }); } catch { continue; }
      await p.waitForTimeout(250); if ((await read(p)).all.join('|') === before && p.url() === url) continue; await visit([...path, n]);
      await p.goBack().catch(() => null); await p.waitForTimeout(250); const now = await read(p); if (now.at !== here || p.url() === 'about:blank') { try { await go(path); } catch { return; } } } };
  await go(start); await visit(start); return left;
}
const people = () => make('marked', "o=coach('mk','Zuri',('drawing',)); b=batch(o,'Zebras'); weekly(o,b,[1,2,3,4,5,6,7],back=20); k=kid(o,'Zoya Zed',[b]); parent(o,'mkp',[(k,'Zoya')]); s=invited(o,'mks','Zain',b); a=invited(o,'mka','Zuhair',b,True); out(OUT,o=o,s=s,a=a)");
// Doors to begin with, "person:first > second"; A3_DOORS replaces them.
const DOORS = (process.env.A3_DOORS ?? 'o:Menu;o:Classes;o:Students;o:Feedback;o:Growth;s:Menu;s:Classes;s:Feedback;a:Menu;a:Students;o:Menu>Settings;o:Menu>Academy;o:Menu>Fees;o:Menu>Enquiries;o:Menu>Marketing kit;o:Menu>Your page;a:Menu>Fees;s:Menu>Settings').split(';').map((x: string) => x.split(':') as ['o' | 's' | 'a', string]);
for (const [who, start] of DOORS) test(`marked ${who} ${start}`, async ({ browser }) => {
  const s = people(), p = await phone(browser);
  await into(p, s[who].email); await p.route('**/rest/v1/library_release*', r => { const one = !/copy/.test(decodeURIComponent(r.request().url().split('select=')[1] ?? '')); return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(one ? { version: 500 } : { version: 500, copy }) }); }); await p.reload(); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(800); const all = await read(p), marked = all.all.filter(x => x.includes(M)).length; check(`R41 control ${who}: the made-up wording is used`, marked > 10, { marked, of: all.all.length });
  const first: string[] = [];
  for (const step of start.split('>')) { const now = await p.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=tab]')].map(e => (e.getClientRects().length ? e.getAttribute('aria-label') || (e.textContent ?? '').trim() : ''))); const n = now.find(x => x.includes(step)); if (!n) { check(`R41 door ${who} ${start}`, false, now.join(' · ')); return; }
    first.push(n); await p.locator('button,[role=button],[role=tab]').nth(now.indexOf(n)).click(); await p.waitForTimeout(900); }
  await shot(p, `marked-${who}`); const left = await walk(p, who, first);
  writeFileSync(`${OUT}/marked-${who}-${start.replace(/\W+/g, '-')}.txt`, `pages ${pages.size} left ${left} makeup ${makeup}\n${[...pages.values()].join('\n')}\n--- words without the mark\n${[...found].map(([k, v]) => `${k.slice(0, 160)}\t${v.slice(0, 160)}`).join('\n')}\n`); console.log(`>> ${who} ${start}: pages ${pages.size}, unmarked ${found.size}, left ${left}, makeup ${makeup}`);
});
