// Lane RTM (round 10): what a class has (no answer, mats, no mats), said on its plan, and every screen that follows it. Real services. RTM_ONLY=Yoga limits it.
// EXPECTED (written first): the plan asks "Some lessons need mats"; "Not yet" is kept (class_kit) and no roll, jump, landing, kick or fall stands on plan, Try this, ideas, month or sheet before "Yes"; after "Yes" they may.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, onboard, sql } from './real';
import { academyOf, home, phone } from './rtc';
const D = '/tmp/claude-0/s/088294314898/scratchpad/shots/rtm/', LOG = '/tmp/claude-0/s/088294314898/scratchpad/rtm/kit.txt';
const RISK = /\brolls?\b|\brolling\b|\blandings?\b|\bland\b|\bkick\w*|\bpunch\w*|break ?fall\w*|\bfall\w*|\bjump\w*|\bhop\w*|\bsun flow|salutation|cartwheel|bridge|\bplank|\bmats?\b/ig;
const say = (x: string) => appendFileSync(LOG, x + '\n');
for (const subject of (process.env.RTM_ONLY ?? 'Gymnastics,Martial arts,Yoga').split(',')) test(subject, async ({ browser }) => {
  test.setTimeout(400_000); const id = subject.toLowerCase().replace(/[^a-z]+/g, ''), mail = `rtm-kit-${id}${Date.now().toString(36)}@example.test`, p = await phone(browser); p.setDefaultTimeout(9000);
  const see = async (n: string) => { await p.waitForTimeout(700); await p.screenshot({ path: `${D}${id}-${n}.png` }); const sh = p.getByTestId('v6-sheet'), w = (await (await sh.count() ? sh.last() : p.locator('body')).innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, ''); say(`## ${id} ${n} RISK=[${[...new Set(w.match(RISK) ?? [])].join(',')}] notice=${/not yet reviewed by a qualified coach/.test(w)}: ${w}`); return w; };
  const go = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say(`!! ${id} ${n} ${String(e).split('\n')[0].slice(0, 120)} ${String(e).match(/waiting for .*/)?.[0].slice(0, 120) ?? ''}`); } return see(n); };
  await onboard(p, { email: mail, name: 'Ananya Rao', gender: 'Female', subjects: subject === 'Gymnastics' ? [subject] : [], week: 'Mon 4pm Ages 6-8, Tue 4pm Ages 9-12' }, async n => { if (n === 'profile' && subject !== 'Gymnastics') { await p.getByText('+ Other').click(); await p.getByRole('checkbox', { name: subject, exact: true }).click(); } });
  const ac = academyOf(mail); say(`MAIL ${id} ${mail} ${ac}`);
  const only = (n: string) => { const s = sql(`select s.id from class_sessions s join batches b on b.id=s.batch_id where b.academy_id='${ac}' and b.name='${n}' and s.starts_at>now() order by s.starts_at limit 1`)[0]; sql(`update class_sessions set status='cancelled' where academy_id='${ac}'`); sql(`update class_sessions set status='scheduled' where id='${s}'`); };
  const plan = async () => { await home(p); await p.getByRole('button', { name: /open plan/i }).first().click(); await p.waitForTimeout(900); };
  const kit = () => sql(`select b.name||':'||k.item||'='||k.have from class_kit k join batches b on b.id=k.batch_id where k.academy_id='${ac}'`).join(' ');
  const round = async (n: string, st: string) => { const k = n.replace(/\D+/g, '') + '-' + st; await go(`${k}-plan`, plan); const q = p.getByTestId('v6-kit'); if (await q.count()) { await q.scrollIntoViewIfNeeded(); await see(`${k}-plan-end`); }
    await home(p); await go(`${k}-try`, () => b(p, /Try this today/).first().click()); await home(p); await go(`${k}-ideas`, () => b(p, /Explore Class Activities/).first().click()); };
  for (const n of ['Ages 6-8', 'Ages 9-12']) { only(n); await round(n, 'none');
    await plan(); await go(`${n.replace(/\D+/g, '')}-tap-no`, async () => { await b(p, 'Not yet').click(); await p.waitForTimeout(1200); }); say(`DB ${kit()}`); await round(n, 'no'); }
  sql(`update class_sessions set status='scheduled' where academy_id='${ac}'`); const road = () => p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click();
  await home(p); await go('no-road', road); await go('no-sheet', () => b(p, /^Use this course/).first().click());
  for (const n of ['Ages 6-8', 'Ages 9-12']) { only(n); await plan(); await go(`${n.replace(/\D+/g, '')}-tap-yes`, async () => { await p.getByTestId('v6-kit').getByText('mats', { exact: true }).click(); await p.waitForTimeout(1200); }); say(`DB ${kit()}`); await round(n, 'mats'); }
  sql(`update class_sessions set status='scheduled' where academy_id='${ac}'`); await home(p); await go('mats-road', road); await go('mats-sheet', () => b(p, /^Use this course/).first().click()); await go('mats-approved', () => b(p, /^Approve/).last().click());
  say('MONTHS ' + sql(`select b.name||': '||(select string_agg(s->>'name',' / ') from jsonb_array_elements(t.stages) s) from batch_teaching_paths t join batches b on b.id=t.batch_id where t.academy_id='${ac}'`).join(' || ')); await p.close();
});
