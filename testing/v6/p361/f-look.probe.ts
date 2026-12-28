// UNFINISHED (P361): left by an agent that was stopped; P314 runs these rows. No result rests on it.
import { test, type Page } from '@playwright/test'; import { b, into, make, menu, PASS, phone, tab } from '../accept3/a-kit'; import { dump } from '../w7/real';
test('look', async ({ browser }) => { const p = await phone(browser); const d = (n: string, w = 1500, q: Page = p) => dump(q, n, w); const st = async (f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', String(e).slice(0, 200)); } };
  const s: any = make('look', "o=coach('look','Ananya Rao'); a=batch(o,'Beginners'); one(o,a,'-10 minutes'); weekly(o,a,[1,2,3,4,5,6,7],'23:30',25); kid(o,'Mira Shah',[a]); kid(o,'Om Patel',[a]); out(OUT,o=o)");
  await into(p, s.o.email); await st(async () => { await b(p, /Mark attendance/).first().click(); await d('attendance'); });
  await st(async () => { await p.goto('/'); await p.waitForTimeout(3500); await tab(p, 'Feedback'); await d('feedback'); });
  await st(async () => { await p.goto('/'); await p.waitForTimeout(3500); await tab(p, 'Students'); await d('students'); await b(p, /Mira/).first().click(); await d('child'); });
  await st(async () => { await p.goto('/'); await p.waitForTimeout(3500); await menu(p, 'Settings'); await d('settings'); });
  await st(async () => { await p.goto('/'); await p.waitForTimeout(3500); await menu(p, 'Your page'); await d('page'); });
  const q = await phone(browser); await q.goto('http://127.0.0.1:18093/'); await q.locator('input:visible').first().fill(s.o.email); await q.locator('input[type=password]').first().fill(PASS); await b(q, 'Sign in').last().click(); await d('off', 4000, q);
  await st(async () => { await q.getByRole('tab', { name: 'Schedule', exact: true }).click(); await d('off-schedule', 1500, q); await b(q, /^Attendance for/).first().click(); await d('off-class', 2000, q); }); });
