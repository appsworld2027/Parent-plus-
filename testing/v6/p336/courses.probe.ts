// P336: what a coach reads in a course on Today, Plan, Prepare, Try this and Feedback, on the real local services. run.sh 18092 courses.probe <folder> "390 chess|..." 3
import { test, type Page } from '@playwright/test';
import { layout } from '../w7/a11y-kit';
import { b, into, make, phone, tab, words } from '../accept3/kit';
import { OUT, say } from './kit';
const CODES = 'calligraphy chess craft drawing general handwriting hindi maths music painting phonetics singing sketching spoken_english storytelling tuition dance football'.split(' '); // the last two did not change (dance: one line)
type P = { email: string; id: string; ac: string };
for (const w of [390, 320]) for (const c of CODES) test(`${w} ${c}`, async ({ browser }) => {
  const s = make<Record<string, P>>(`c${w}${c}`, `o=coach('c${w}${c}','Asha Rao',('${c}',)); a=batch(o,'Little Stars 4-5 years'); d=batch(o,'Juniors 9-12 years'); weekly(o,a,[1,2,3,4,5,6,7],'21:00'); weekly(o,d,[1,2,3,4,5,6,7],'22:15'); kid(o,'Tia Test',[a],5); kid(o,'Vir Test',[d],10); one(o,a,'-3 hours'); out(OUT,o=o)`);
  const p = await phone(browser, { viewport: { width: w, height: 812 } }); await into(p, s.o.email);
  const look = async (n: string, ms = 900) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${OUT}/shots/${c}--${n}-${w}.png` }); const v = await p.locator('textarea:visible,input:visible').evaluateAll(l => l.map(e => (e as HTMLInputElement).value).filter(Boolean)), t = await words(p) + (v.length ? ' | FIELDS: ' + v.join(' ~ ') : ''); say(`${w} ${c} ${n}`, t); const l = await layout(p as Page); if (l.length) say(`${w} ${c} ${n} LAYOUT`, l); const odd = t.match(/undefined|null|NaN|\[object|\{\w+\}| ,|\.\./g), parts = t.split(' | ').filter(x => x.length > 28), twice = [...new Set(parts.filter((x, i) => parts.indexOf(x) !== i))]; if (odd) say(`${w} ${c} ${n} ODD`, odd); if (twice.length) say(`${w} ${c} ${n} TWICE`, twice); };
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); await look(n); } catch (e) { say(`${w} ${c} ${n} NOT REACHED`, String(e).split('\n')[0]); } };
  const home = async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 15000 }); await p.waitForTimeout(700); };
  await look('1today'); await step('2try', () => b(p, /Try this today/).first().click()); await home();
  await step('3plan', () => b(p, /open plan$/).first().click());
  await step('4prepare', () => b(p, /Make it your own/).first().click()); await home();
  await step('7plan-9-12', async () => { await tab(p, 'Classes'); await b(p, /^Open Juniors/).first().click(); await p.waitForTimeout(900); await p.getByText('Plan', { exact: true }).first().click(); }); await home();
  await step('5feedback', async () => { await tab(p, 'Feedback'); });
  await step('6children', async () => { await b(p, /^(Steady|Growing|Shining|Great)/).first().click(); await b(p, 'Preview message').click(); });
});
