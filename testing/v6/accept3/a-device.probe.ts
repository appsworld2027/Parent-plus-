// P303 A: rule 39 (the look is the coach's, not the phone's) and rule 34 (one change reaches Today, page, card, poster), rule 40 on screens.
import { test, type Page } from '@playwright/test';
import { accents, check, home, into, kit, make, menu, people, phone, shot, sql, words, yours } from './a-kit';
/** What the look does to the page, as a browser computes it. */
const look = (p: Page) => p.evaluate(() => { const g = new Set<string>(); document.querySelectorAll('*').forEach(e => { if (e.tagName === 'STOP') return; const s = getComputedStyle(e).backgroundImage; if (/gradient/.test(s)) g.add(s.slice(0, 160)); }); document.querySelectorAll('stop').forEach(e => g.add('stop ' + getComputedStyle(e).stopColor)); const t = [...document.querySelectorAll('[data-testid^=v6-] *')].find(e => e.children.length === 0 && (e.textContent || '').length > 5) as HTMLElement; return { font: getComputedStyle(t).fontFamily.slice(0, 40), paint: [...g].sort().join(' ; ') }; });
const pick = async (p: Page, name: string) => { await p.getByRole('radio', { name, exact: true }).or(p.getByRole('button', { name, exact: true })).or(p.getByRole('radio', { name: new RegExp('^' + name) })).first().click(); await p.waitForTimeout(250); };
test('R39 two phones', async ({ browser }) => {
  const s = make('a39', "o=coach('a39','Neha Gupta',('gymnastics',),'F'); b=batch(o,'Tumblers'); weekly(o,b,[1,2,3,4,5,6,7],at='14:00'); out(OUT,o=o)");
  const a = await phone(browser), z = await phone(browser); await into(a, s.o.email); await into(z, s.o.email); const first = await look(z);
  await yours(a); for (const n of ['Man, beard', 'Night Court', 'Coral', 'Large', 'Professional', 'Classic serif']) await pick(a, n); await a.waitForTimeout(1200); await shot(a, 'R39-a');
  const row = sql(`select theme_id,palette_id,avatar_id,size_id,tone_id,font_id from coach_look where user_id='${s.o.id}'`); check('R39 on the account', row[0] === 'theme:gymnastics.night-court\tpalette:gymnastics.coral\tavatar:m2\tsize:L\ttone:professional\tfont:classic', row);
  await home(a); const wa = await words(a), la = await look(a), ca = await accents(a); await shot(a, 'R39-a-today');
  await home(z); const wz = await words(z), lz = await look(z), cz = await accents(z); await shot(z, 'R39-z-today');
  const flat = (x: string) => x.replace(/in \d+ h[^|]*/g, ''); check('R39 phone B same', JSON.stringify(la) === JSON.stringify(lz) && flat(wa) === flat(wz) && JSON.stringify(ca) === JSON.stringify(cz), [lz, cz.ring, flat(wz).slice(0, 200)]); check('R39 control: it changed', JSON.stringify(first) !== JSON.stringify(lz), first);
  await menu(a, 'Settings'); await a.getByText('Sign out', { exact: true }).last().click(); await a.waitForTimeout(800); const sure = a.getByRole('button', { name: /^(Sign out|Yes)/ }).last(); if (!await a.getByTestId('v6-welcome').count() && await sure.count()) await sure.click(); await a.getByTestId('v6-welcome').waitFor({ timeout: 10000 }); check('R39 nothing left', !/night-court/.test(await a.evaluate(() => JSON.stringify({ ...localStorage }))), 'local copy gone');
  await into(a, s.o.email); await home(a); check('R39 after signing out', JSON.stringify(await look(a)) === JSON.stringify(lz), (await look(a)).font);
  // offline: chosen on A without a connection, reaches the account and B later
  await yours(a); await a.context().setOffline(true); await pick(a, 'Sky'); await a.waitForTimeout(700); check('R39 offline words', /not saved|saved|offline|connection/i.test(await words(a)), (await words(a)).slice(0, 160)); await shot(a, 'R39-offline'); const mid = sql(`select palette_id from coach_look where user_id='${s.o.id}'`)[0];
  await a.context().setOffline(false); await a.waitForTimeout(6500); check('R39 back online', mid === 'palette:gymnastics.coral' && sql(`select palette_id from coach_look where user_id='${s.o.id}'`)[0] === 'palette:gymnastics.sky', sql(`select palette_id from coach_look where user_id='${s.o.id}'`)); await home(z); check('R39 B follows', (await accents(z)).ring === 'rgb(196, 212, 255)', await accents(z));
});
test('R34 one change everywhere', async ({ browser }) => {
  const s = make('a34', "o=coach('a34','Farah Khan',('drawing',),'F'); b=batch(o,'Colours'); weekly(o,b,[1,2,3,4,5,6,7],at='14:00'); kid(o,'Om Test',[b]); out(OUT,o=o)");
  const p = await phone(browser); await into(p, s.o.email); const all = async (n: string) => { const r: Record<string, unknown> = {}; await home(p); r.today = await look(p); r.accent = (await accents(p)).band; await shot(p, `R34-${n}-today`); await menu(p, 'Your page'); r.page = await look(p); await shot(p, `R34-${n}-page`); for (const [k, x] of [['card', /Digital card/], ['poster', /Poster/], ['wa', /WhatsApp/]] as const) { await kit(p, x); r[k] = await look(p); await shot(p, `R34-${n}-${k}`); } r.who = await people(p); return r; };
  const was = await all('1'); await yours(p); await pick(p, 'Ink Night'); await pick(p, 'Gold'); await pick(p, 'Clean sans'); await p.waitForTimeout(900); const now = await all('2');
  for (const k of Object.keys(was)) if (k !== 'who') check(`R34 ${k} changed`, JSON.stringify(was[k]) !== JSON.stringify(now[k]), [was[k], now[k]]);
  // another gender and subject on the profile: every place follows
  make('a34b', `u=U('${s.o.email}'); must(u.rpc('save_coach_profile',p_gender='M',p_expertise=['football'],p_phone='',p_class_name='',p_lat=None,p_lng=None)); out(OUT)`);
  const last = await all('3'); check('R34/46 subject and gender changed', /football-male/.test(JSON.stringify(last.who)) && /drawing-female/.test(JSON.stringify(now.who)), last.who); for (const k of ['today', 'page', 'card', 'poster']) check(`R34 ${k} follows subject`, JSON.stringify(last[k]) !== JSON.stringify(now[k]), last[k]);
});
