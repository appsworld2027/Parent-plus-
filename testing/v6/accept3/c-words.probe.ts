// P303 tester C, V6-R-45: the published wording refused, hanging or malformed (page.route only, never the database); every screen keeps the words it had. Control: a good release changes its line.
import { test, type BrowserContext } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { b, check, into, OUT, phone, tab, words } from './kit';
import { INSIDE, type Full } from './c-states';
const KEY = 'app|fees.parents-pay-you-directly-by-upi-link-you-con', LINE = 'Parents pay you directly by UPI link. You confirm.';
const json = (x: unknown) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof x === 'string' ? x : JSON.stringify(x) });
/** version answer, copy answer; a string is sent as it is. */
const KINDS: Record<string, [unknown, unknown] | '500' | 'hang'> = { none: [[], []], '500': '500', hang: 'hang', html: ['<html>busy</html>', '<html>busy</html>'], shape: [{ version: 7 }, { version: 7, copy: 5 }], empties: [{ version: 8 }, { version: 8, copy: { [KEY]: '', 'app|common.today': null, 'app|common.classes': 5, 'app|common.students': '   ', 'app|common.feedback': '{nobody}', 'app|made.up': 'x' } }], good: [{ version: 9 }, { version: 9, copy: { [KEY]: 'Families pay you by UPI. You say when it came.' } }] };
async function release(c: BrowserContext, kind: string) { let n = 0; await c.route(/\/rest\/v1\/library_release/, async r => { if (r.request().method() === 'OPTIONS') return r.continue(); n++; const k = KINDS[kind]; if (k === 'hang') return; if (k === '500') return r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: 'x' }); await r.fulfill(json(k[/copy/.test(decodeURIComponent(r.request().url()).split('select=')[1] ?? '') ? 1 : 0])); }); return () => n; }
const plain = (s: string) => s.replace(/\d+/g, '#');
const kind = process.env.C_KIND ?? 'none';
test(`wording ${kind}`, async ({ browser }) => {
  const s: Full = JSON.parse(readFileSync(`${OUT}/cst.json`, 'utf8')), g = await phone(browser), n0 = await release(g.context(), kind), all: Record<string, string> = {};
  await g.goto('/'); await b(g, /Get started/).waitFor({ timeout: 25000 }); all.welcome = plain(await words(g)).split(' | ').slice(-6).join(' | '); await b(g, /Get started/).click(); await g.waitForTimeout(500); all.auth = plain(await words(g)); await g.goto(`/c/${s.tok}`); await b(g, 'Ask a question').waitFor({ timeout: 25000 }); all.par_open = plain(await words(g)); await b(g, 'Ask a question').click(); await g.waitForTimeout(400); all.par_faq = plain(await words(g)); await g.context().close();
  const p = await phone(browser), n = await release(p.context(), kind); await into(p, s.o.email);
  for (const [, name, who, steps] of INSIDE) if (who === 'o') try { if (await p.getByTestId('v6-bottombar').count()) await tab(p, 'Today'); else { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); } await p.waitForTimeout(300); for (const x of steps) { await x(p); await p.waitForTimeout(250); } await p.waitForTimeout(450); await p.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 8000 }).catch(() => undefined); all[name] = plain(await words(p)); if (name === 'fees') await p.screenshot({ path: `${OUT}/shots/r45-${kind}-fees.png` }); } catch (e) { all[name] = 'NOT REACHED ' + String(e).slice(0, 120); }
  writeFileSync(`${OUT}/words-${kind}.json`, JSON.stringify(all, null, 1)); check(`R45 ${kind}: asked for`, n0() + n() > 0 || kind === 'none', [n0(), n()]);
  if (kind === 'none') { check('R45 baseline', Object.values(all).every(x => !x.startsWith('NOT')) && all.fees.includes(LINE), Object.entries(all).filter(([, x]) => x.startsWith('NOT'))); return; }
  const base: Record<string, string> = existsSync(`${OUT}/words-none.json`) ? JSON.parse(readFileSync(`${OUT}/words-none.json`, 'utf8')) : {}, differ = Object.keys(base).filter(k => base[k] !== all[k]);
  if (kind === 'good') check('R45 control: a good release changes its one line and no other screen', all.fees.includes('Families pay you by UPI') && differ.join() === 'fees', [differ, all.fees]); else check(`R45 ${kind}: every screen has the same words`, differ.length === 0, differ.map(k => [k, base[k].slice(0, 300), all[k].slice(0, 300)]));
});
