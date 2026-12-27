// P303 A: rules 03, 05, 46 on the screens.
import { test, type Page } from '@playwright/test';
import { accents, check, home, into, kit, make, menu, people, phone, shot, words, yours } from './a-kit';
const one = (o: Record<string, string>) => new Set(Object.values(o)).size === 1 && !Object.values(o).some(v => /none|^-$/.test(v));
/** Theme names and palette names offered on Make it yours. */
const offered = async (p: Page) => p.evaluate(() => ({ themes: [...document.querySelectorAll('[role=radio],[role=button]')].map(e => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim()).filter(Boolean) }));
test('R03 one colour', async ({ browser }) => {
  const s = make('a03', "for t,n,g,x in (('d','Asha Rao','F','drawing'),('f','Vikram Das','M','football'),('n','Sam Paul','','dance')):\n  o=coach('a03'+t,n,(x,),g or None); b=batch(o,'Squad'); weekly(o,b,[1,2,3,4,5,6,7],at='14:00'); kid(o,'Om Test',[b]); globals()[t]=o\nout(OUT,d=d,f=f,n=n)");
  const seen: string[] = [];
  for (const [k, pal] of [['d', 'Rose'], ['f', 'Orange'], ['n', 'Lilac']] as const) {
    const p = await phone(browser); await into(p, s[k].email); const was = await accents(p); await shot(p, `R03-${k}-1`);
    await yours(p); await p.getByRole('radio', { name: pal, exact: true }).or(p.getByRole('button', { name: pal, exact: true })).first().click(); await p.waitForTimeout(600); await home(p); const now = await accents(p); await shot(p, `R03-${k}-2`); seen.push(was.ring, now.ring);
    check(`R03 ${k} before`, one(was), was); check(`R03 ${k} after ${pal}`, one(now) && now.ring !== was.ring, now); await p.context().close(); }
  check('R03 differ', new Set(seen).size >= 5, seen);
});
test('R05 by subject, never by gender', async ({ browser }) => {
  const s = make<Record<string, { email: string }>>('a05', "import json as J\nw={}\nfor x in ('drawing','football','chess'):\n  for g in ('F','M',''):\n    w[x+(g or 'none')]=coach('a05'+x+g,'Kiran Shah',(x,),g or None); o=w[x+(g or 'none')]; weekly(o,batch(o,'Squad'),[1,3,5],at='14:00')\nout(OUT,**w)");
  const got: Record<string, string> = {};
  for (const k of Object.keys(s)) { const p = await phone(browser); await into(p, s[k].email); await yours(p); const w = await offered(p); const tail = w.themes.slice(w.themes.findIndex(x => /Neutral, beanie/.test(x)) + 1).join(' · '); got[k] = tail; if (k === 'drawingF' || k === 'footballnone') await shot(p, 'R05-' + k); await p.context().close(); }
  for (const x of ['drawing', 'football', 'chess']) check(`R05 ${x} same for all genders`, got[x + 'F'] === got[x + 'M'] && got[x + 'F'] === got[x + 'none'] && got[x + 'F'].length > 60, got[x + 'F']);
  check('R05 subjects differ', new Set([got.drawingF, got.footballF, got.chessF]).size === 3, [got.drawingM.slice(0, 80), got.footballM.slice(0, 80), got.chessM.slice(0, 80)]);
});
