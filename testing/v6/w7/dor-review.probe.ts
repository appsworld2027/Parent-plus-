// Lane DOR (round 2), QA-DEF-13315: a coach's saved words go to the owner, who sends them or gives them back. Owner, coach and connected parent are signed in at the same time.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, classNow, PASS, SHOTS, signIn, sql, watch } from './real';
const st = JSON.parse(readFileSync(SHOTS + 'dor-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const db = () => sql(`select o.status,o.audience,o.revision,coalesce(f.state,'-'),(select string_agg(h.state,',') from parent_feedback_handoffs h where h.observation_id=o.id),left(o.note,60) from observations o left join feedback_for_owner f on f.observation_id=o.id join academies a on a.id=o.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.owner}' order by o.created_at`);
/** The words above the bottom bar, and the picture. */
export const brief = async (p: Page, name: string, wait = 700) => { await p.waitForTimeout(wait); await p.screenshot({ path: `${SHOTS}${name}.png` }); console.log(`## ${name}: ${(await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '').slice(0, 420)}`); };
test('saved words, owner, parent', async ({ browser }) => {
  test.setTimeout(200_000); console.log('class', classNow(st.owner, 10));
  const [c, w, px] = await Promise.all([0, 1, 2].map(async () => (await browser.newContext(o)).newPage())), logs = [c, w, px].map(watch); let n = 0;
  const step = async (p: Page, x: string, f: () => Promise<unknown>, wait = 900) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 260)); } await brief(p, `dor-r${String(++n).padStart(2, '0')}-${x}`, wait); const l = logs.flatMap(z => z.splice(0)); if (l.length) console.log('   E:', l.join(' || ').slice(0, 500)); };
  const sees = async (word: string) => { await b(px, 'Refresh family records').click(); await px.waitForTimeout(1800); return (await px.locator('body').innerText()).includes(word); };
  const tab = (p: Page, x: string) => b(p, new RegExp(x + '$')).last().click();
  await signIn(c, st.coach); await c.getByTestId('v6-today').waitFor(); await signIn(w, st.owner); await w.getByTestId('v6-today').waitFor();
  await px.goto('/parent'); await px.getByLabel('Email address').first().fill(st.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor();
  const write = async (who: string, text: string) => { if (await b(c, 'Back to Today').count()) await b(c, 'Back to Today').click(); await tab(c, 'Feedback'); await c.waitForTimeout(900); await b(c, /Type$/).click(); if (who) await b(c, who).click(); await c.getByLabel('Write feedback').fill(text); await b(c, 'Preview message').click(); await c.waitForTimeout(700); };
  await step(c, 'c-review', () => write('Mira S', 'mixed nine greens in class today'));
  await step(c, 'c-saved', () => b(c, 'Approve and save for the owner').dblclick(), 1500); console.log('DB', db(), 'parent sees', await sees('nine greens'));
  await step(w, 'o-today', () => w.reload().then(() => w.getByTestId('v6-today').waitFor()), 2000); console.log('bell dot', await b(w, /^Notifications/).first().getAttribute('aria-label'));
  await step(w, 'o-notif', () => b(w, /^Notifications/).first().click()); await step(w, 'o-review', () => b(w, /message.* to approve/).click());
  console.log('before approval parent sees', await sees('nine greens'));
  await step(w, 'o-sent', () => b(w, 'Approve and send').dblclick(), 1800); console.log('DB', db(), 'after approval parent sees', await sees('nine greens')); await px.screenshot({ path: SHOTS + 'dor-r-parent.png', fullPage: true });
  // Given back
  await step(c, 'c-saved2', async () => { await write('Mira S', 'talked over others and was sent outside'); await b(c, 'Approve and save for the owner').click(); }, 1500);
  await step(w, 'o-review2', async () => { await w.reload(); await w.getByTestId('v6-today').waitFor(); await w.waitForTimeout(1500); await b(w, /^Notifications/).first().click(); await b(w, /to approve/).click(); });
  await step(w, 'o-gaveback', () => b(w, /Give it back/).click(), 500); console.log('DB', db(), 'parent sees', await sees('sent outside'));
  await step(c, 'c-notif', async () => { await b(c, 'Back to Today').click(); await c.reload(); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(2000); await b(c, /^Notifications/).first().click(); }, 1500);
  await step(c, 'c-returned', () => b(c, /not sent/).click()); await step(c, 'c-rewrite', () => b(c, 'Write it again').click());
  await step(c, 'c-resaved', async () => { await c.getByLabel('Write feedback').fill('is learning to wait for a turn'); await b(c, 'Preview message').click(); await b(c, 'Approve and save for the owner').click(); }, 1500); console.log('DB', db());
  // The coach's words change while the owner has them open: the server must not send words the owner did not read.
  await step(w, 'o-open3', async () => { if (await b(w, /Back to Today/).count()) await b(w, /Back to Today/).click(); await w.reload(); await w.getByTestId('v6-today').waitFor(); await w.waitForTimeout(1500); await b(w, /^Notifications/).first().click(); await b(w, /to approve/).click(); });
  sql(`update observations set note='is learning to wait; EDITED after reading', revision=revision+1 where id=(select f.observation_id from feedback_for_owner f join observations x on x.id=f.observation_id join academies a on a.id=f.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.owner}' and f.state='waiting' and not exists(select 1 from parent_feedback_handoffs h where h.observation_id=f.observation_id) limit 1)`);
  await step(w, 'o-edited', () => b(w, 'Approve and send').click(), 1500); console.log('DB', db(), 'parent sees', await sees('EDITED')); await step(w, 'o-edited-again', () => b(w, 'Approve and send').click(), 1500); console.log('DB', db(), 'parent sees', await sees('EDITED'));
});
