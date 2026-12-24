// Lane RTM (round 10): ten classes in a row before and after "Use this course", on the plan screen; and a class whose lesson of today was kept earlier. Real services. RTM_CASES picks.
// EXPECTED (written first): lessons move on, no lesson twice in a row while another fits; after confirming, the first classes are of week 1; the taught class keeps its lesson.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, onboard, sql } from './real';
import { academyOf, home, phone } from './rtc';
const D = '/tmp/claude-0/s/088294314898/scratchpad/shots/rtm/', LOG = '/tmp/claude-0/s/088294314898/scratchpad/rtm/row.txt', say = (x: string) => { appendFileSync(LOG, x + '\n'); };
const CASES: Record<string, { subject: string; week: string; n: number; keep?: boolean; nomats?: boolean }> = {
  craft: { subject: 'Craft', week: 'Mon Tue Wed Thu Fri Sat Sun 5pm Kids Craft', n: 9 }, craftkeep: { subject: 'Craft', week: 'Mon Tue Wed Thu Fri Sat Sun 5pm Kids Craft', n: 8, keep: true },
  chess: { subject: 'Chess', week: 'Mon Wed 4pm Chess Ages 6-8', n: 10 }, gym: { subject: 'Gymnastics', week: 'Mon Wed 4pm Ages 6-8', n: 10 }, drawing: { subject: 'Drawing & Art', week: 'Mon Wed 4pm Ages 9-12', n: 10 }, craft2: { subject: 'Craft', week: 'Mon Wed 4pm Ages 6-8', n: 4 }, singing: { subject: 'Singing', week: 'Mon Wed 4pm Ages 6-8', n: 3 }, yogano: { subject: 'Yoga', week: 'Mon Wed 4pm Ages 6-8', n: 4, nomats: true }, badminton: { subject: 'Badminton', week: 'Tue Thu 5pm Evening Group', n: 6 } };
for (const k of (process.env.RTM_CASES ?? 'craft,craftkeep').split(',')) test(k, async ({ browser }) => {
  test.setTimeout(300_000); const c = CASES[k], mail = `rtm-row-${k}${Date.now().toString(36)}@example.test`, p = await phone(browser); p.setDefaultTimeout(9000); const four = ['Gymnastics', 'Drawing & Art'].includes(c.subject);
  await onboard(p, { email: mail, name: 'Ananya Rao', gender: 'Female', subjects: four ? [c.subject] : [], week: c.week }, async n => { if (n === 'profile' && !four) { await p.getByText('+ Other').click(); const x = p.getByRole('checkbox', { name: new RegExp('^' + c.subject) }); await x.first().click(); } });
  const ac = academyOf(mail); say(`\nMAIL ${k} ${mail} ${ac} ${sql(`select now()`)}`); const all = sql(`select s.id, to_char(s.starts_at at time zone 'Asia/Kolkata','Dy DD Mon HH24:MI') from class_sessions s where s.academy_id='${ac}' and s.starts_at>now() order by s.starts_at limit ${c.n}`).map(x => x.split('\t'));
  const open = async (id: string) => { sql(`update class_sessions set status=case when id='${id}' then 'scheduled' else 'cancelled' end where academy_id='${ac}'`); await home(p); await p.getByRole('button', { name: /open plan/i }).first().click(); await p.getByText('YOU’LL NEED').or(p.getByText('No plan yet')).or(p.getByText(/you.ll need/i)).first().waitFor(); };
  const title = async () => { const w = (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '); return w.match(/THEME \| ([^|]+) \|/i)?.[1] ?? 'NONE ' + w.slice(0, 200); };
  const read = async (n: string, from = 0) => { const got: string[] = []; for (const [i, [id, at]] of all.entries()) if (i >= from) { await open(id); got.push(`${at.slice(0, 6)}: ${await title()}`); if (i < 3) await p.screenshot({ path: `${D}row-${k}-${n}-${i}.png` }); } sql(`update class_sessions set status='scheduled' where academy_id='${ac}'`); say(`${n}: ${got.join(' | ')}`); };
  if (c.nomats) { await open(all[0][0]); await b(p, 'Not yet').click(); await p.waitForTimeout(1200); }
  await read('before'); if (c.nomats) { await p.close(); return; }
  let from = 0; if (c.keep) { await open(all[0][0]); await p.getByText('Try this today').last().click(); await b(p, 'Add to my next class').click(); await p.waitForTimeout(1500); sql(`update class_sessions set status='scheduled' where academy_id='${ac}'`); sql(`update class_sessions set starts_at=now()-interval '3 hours', ends_at=now()-interval '2 hours' where id='${all[0][0]}'`); say('kept: ' + sql(`select plan->>'title' from session_plans where session_id='${all[0][0]}'`)); from = 1; }
  await home(p); await p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click(); await b(p, /^Use this course/).first().click(); await b(p, /^Approve/).last().click(); await p.waitForTimeout(1500); await p.screenshot({ path: `${D}row-${k}-approved.png` });
  say('month: ' + sql(`select (select string_agg(s->>'name',' / ') from jsonb_array_elements(t.stages) s) from batch_teaching_paths t where t.academy_id='${ac}'`)); await read('after', from); await p.close();
});
