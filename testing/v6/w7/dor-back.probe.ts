// Lane DOR (round 2): the class that phone A cancelled and told about is put back on phone B; then phone A is asked again. The live page as a visitor. The assistant and the coach's own page.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, SHOTS, signIn, sql } from './real';
import { door } from './dor';
const st = JSON.parse(readFileSync(SHOTS + 'dor-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const told = () => sql(`select x.created_at::time(0), to_jsonb(x)->>'body' from batch_announcements x join academies a on a.id=x.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.owner}' order by 1`);
const thu = async (x: Page) => { await x.goto('/'); await x.getByTestId('v6-today').waitFor({ timeout: 9000 }); await b(x, /Classes$/).last().click(); await x.waitForTimeout(1200); await b(x, /^Thu 24/).click(); await x.waitForTimeout(400); };
test('put back on B, cancelled again on A', async ({ browser }) => {
  test.setTimeout(100_000); const [p, q, v] = await Promise.all([0, 1, 2].map(async () => (await browser.newContext(o)).newPage())); for (const x of [p, q]) { await signIn(x, st.owner); await x.getByTestId('v6-today').waitFor({ timeout: 9000 }); await thu(x); }
  const act = async (x: Page, first: RegExp, then: RegExp) => { await b(x, /Beginners, 3 students/).first().click(); await x.waitForTimeout(500); const m = x.evaluate(() => new Promise<string>(done => { const t0 = performance.now(), out: string[] = []; let last = ''; const f = () => { const e = document.querySelector('[data-testid=v6-sheet]') as HTMLElement | null; let o = 1; for (let q: HTMLElement | null = e; q; q = q.parentElement) o *= Number(getComputedStyle(q).opacity); const now = e ? `y${Math.round(e.getBoundingClientRect().top)} o${o.toFixed(1)} ${document.getAnimations().map(a => (a.effect as KeyframeEffect).getTiming().duration).join(',')}` : 'none'; if (now !== last) { out.push(`${Math.round(performance.now() - t0)}:${now}`); last = now; } if (performance.now() - t0 < 900) requestAnimationFrame(f); else done(out.slice(0, 9).join(' | ')); }; f(); })); await b(x, first).last().click(); console.log('sheet', await m); const why = x.locator('[data-testid=v6-sheet] input, [data-testid=v6-sheet] textarea').first(); if (await why.count()) await why.fill('Hall closed'); if (await b(x, then).count()) await b(x, then).last().click(); await x.waitForTimeout(2200); };
  const cancelled = async (x: Page) => /CANCELLED/i.test(await x.locator('body').innerText()); console.log('A starts cancelled', await cancelled(p));
  if (!await cancelled(p)) { await act(p, /^Cancel the class/, /^Cancel and tell/); console.log('A cancelled', told()); await thu(q); }
  await act(q, /back on/, /^Put it back and tell/); await door(q, 'back-b', 100); console.log('B put back', told());
  await thu(p); await act(p, /^Cancel the class/, /^Cancel and tell/); await door(p, 'back-a', 100); console.log('A cancelled again', told());
  await thu(q); await door(q, 'back-b2', 100); await act(q, /back on/, /^Put it back and tell/); console.log('B put back again', told());
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await b(p, 'Menu').click(); await b(p, /Your page/).click(); await p.waitForTimeout(1500); const url = (await p.locator('body').innerText()).match(/\/c\/[a-z0-9-]+/)?.[0]; await v.goto(url ?? '/c/none'); await door(v, 'visitor-live', 2500);
});
