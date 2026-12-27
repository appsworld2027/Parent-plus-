// Lane RTM (round 10): plans saved and months approved before "this class has no mats": the coach's plan, the course, the month the parent reads. Real services.
// EXPECTED (written first): after "Not yet"/tapping mats off no roll, jump or landing stands in a plan; the coach is told and keeps the own words; the owner is told the weeks no longer fit; after confirming again the parent reads the new weeks.
import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from '@playwright/test';
import { b, onboard, PASS, sql } from './real';
import { academyOf, home, phone } from './rtc';
const D = '/tmp/claude-0/s/088294314898/scratchpad/shots/rtm/', LOG = '/tmp/claude-0/s/088294314898/scratchpad/rtm/saved.txt', say = (x: string) => appendFileSync(LOG, x + '\n');
const RISK = /\brolls?\b|\brolling\b|\blandings?\b|\bland\b|\bkick\w*|\bpunch\w*|break ?fall\w*|\bfalling\b|\bjump\w*|\bhop\w*|\bmats?\b/ig;
test('saved', async ({ browser }) => {
  test.setTimeout(400_000); const mail = `rtm-sav${Date.now().toString(36)}@example.test`, p = await phone(browser); p.setDefaultTimeout(9000);
  const words = async (q = p) => { const sh = q.getByTestId('v6-sheet'); return (await (await sh.count() ? sh.last() : q.locator('body')).innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, ''); };
  const see = async (n: string, q = p) => { await q.waitForTimeout(900); await q.screenshot({ path: `${D}sav-${n}.png` }); const w = await words(q); say(`## ${n} RISK=[${[...new Set(w.match(RISK) ?? [])]}]: ${w.slice(0, 2300)}`); return w; };
  await onboard(p, { email: mail, name: 'Ananya Rao', gender: 'Female', subjects: ['Gymnastics'], week: 'Mon Wed 4pm Ages 6-8, Tue 4pm Ages 9-12' }); const ac = academyOf(mail); say(`MAIL ${mail} ${ac}`);
  const ids = (n: string) => sql(`select s.id from class_sessions s join batches b on b.id=s.batch_id where b.academy_id='${ac}' and b.name='${n}' and s.starts_at>now() order by s.starts_at limit 6`), A = ids('Ages 6-8'), B = ids('Ages 9-12');
  const open = async (id: string) => { sql(`update class_sessions set status=case when id='${id}' then 'scheduled' else 'cancelled' end where academy_id='${ac}'`); await home(p); await p.getByRole('button', { name: /open plan/i }).first().click(); await p.waitForTimeout(1100); }, all = () => sql(`update class_sessions set status='scheduled' where academy_id='${ac}'`);
  const addIdea = async () => { await p.getByText('Try this today').last().click(); await b(p, 'Add to my next class').click(); await p.waitForTimeout(1200); }, road = async () => { all(); await home(p); await p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click(); await p.waitForTimeout(900); }, approve = async () => { await b(p, /^Use this course/).first().click(); await b(p, /^Approve/).last().click(); await p.waitForTimeout(1500); };
  const db = (n: string) => say(`DB ${n}: ${sql(`select b.name, p.plan->>'title', p.plan->>'own', (p.plan->'stages')::text ~* 'try this' from session_plans p join class_sessions c on c.id=p.session_id join batches b on b.id=c.batch_id where c.academy_id='${ac}'`).join(' || ')} ;; ${sql(`select b.name||': '||(select string_agg(s->>'name',' / ') from jsonb_array_elements(t.stages) s)||' v'||t.version from batch_teaching_paths t join batches b on b.id=t.batch_id where t.academy_id='${ac}'`).join(' || ')}`);
  // (b) an idea added while nothing was answered
  await open(B[0]); await addIdea(); await open(B[0]); await see('b-idea-none'); await b(p, 'Not yet').click(); await p.waitForTimeout(1200); await see('b-idea-then-no');
  // mats yes, month, a jump idea and own words saved
  await open(A[0]); await b(p, 'Yes, we have it').click(); await p.waitForTimeout(1200); await road(); await approve(); let roll = -1; const titles: string[] = [];
  for (const [i, id] of A.entries()) { await open(id); const t = (await words()).match(/THEME \| ([^|]+) \|/i)?.[1] ?? '?'; titles.push(t); if (roll < 0 && /Roll/i.test(t)) { roll = i; await addIdea(); await open(id); await b(p, 'Make it your own').click(); await p.getByLabel('Your plan', { exact: true }).last().fill('Start with a story about a round seed.'); await b(p, 'Save my plan').click(); await p.waitForTimeout(1500); await open(id); await see('a-roll-saved'); } }
  say('titles with mats: ' + titles.join(' | ')); db('mats');
  const par = execFileSync('python3', ['testing/v6/w7/rtm_parent.py', mail, 'Ages 6-8'], { encoding: 'utf8', cwd: '/home/user/Parent-plus-' }).trim().split('\n').pop()!; say('PARENT ' + par);
  const x = await phone(browser); await x.goto('/parent'); await x.waitForTimeout(1500); if (!await x.getByLabel(/^Email/).count()) await x.getByRole('button', { name: /already have|^Sign in$/i }).first().click(); await x.getByLabel(/^Email/).first().fill(par); await x.locator('input[type=password]').first().fill(PASS); await x.getByRole('button', { name: /^(Sign in|Log in)$/ }).last().click(); await x.waitForTimeout(5000);
  const parent = async (n: string) => { await x.reload(); await x.waitForTimeout(4500); const h = x.getByText(/This month we explore|Rolling and landing|Scarves and/).first(); if (await h.count()) await h.scrollIntoViewIfNeeded(); await x.screenshot({ path: `${D}sav-parent-${n}.png` }); const w = await words(x); say(`PARENT ${n} RISK=[${[...new Set(w.match(RISK) ?? [])]}]: ${w.slice(0, 1800)}`); };
  await parent('mats');
  await open(A[roll]); await p.getByTestId('v6-kit').getByText('mats', { exact: true }).click(); await p.waitForTimeout(1500); await see('a-roll-then-no'); await p.getByTestId('v6-kit').scrollIntoViewIfNeeded(); await see('a-roll-then-no-end'); await parent('no-before-confirm');
  const after: string[] = []; for (const id of A) { await open(id); after.push((await words()).match(/THEME \| ([^|]+) \|/i)?.[1] ?? '?'); } say('titles no mats: ' + after.join(' | '));
  await road(); await see('road-no'); await b(p, /^Use this course/).first().click(); await see('sheet-no'); await b(p, /^Approve/).last().click(); await p.waitForTimeout(1500); await see('road-no-approved'); db('no'); await parent('no-confirmed');
  await open(A[roll]); await see('a-roll-after-confirm'); await p.getByTestId('v6-kit').getByText('mats', { exact: true }).click(); await p.waitForTimeout(1500); await see('a-roll-yes-again'); all(); await x.close(); await p.close();
});
