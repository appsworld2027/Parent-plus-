// Lane RTR (from rtp10) 3: QA-DEF-13414 and 13415. One owner, the facts changed one at a time in the local database: Today, tip at At a glance, opportunities, Menu and Settings for each type; empty states by type.
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
import { ac, buttons, door, home, join, keep, menu, phone, say, st, steps } from './rtr-pkit';
type W = [number, string, number, number, string?];
const plan = (a: string, week: W[]) => { const bs = sql(`select id from batches where academy_id='${a}' order by created_at,id`); sql(`delete from class_sessions where academy_id='${a}'`); for (const [d, at, m, i, room] of week) sql(`insert into class_sessions(academy_id,batch_id,starts_at,ends_at,room,status) select '${a}','${bs[i % bs.length]}',t,t+interval '${m} min','${room ?? ''}','scheduled' from (select ((date_trunc('week',(now() at time zone 'Asia/Kolkata'))+interval '${d} days'+interval '1 week'*w+time '${at}') at time zone 'Asia/Kolkata') t from generate_series(0,5) w) x where t>now()`); };
const day: W[] = [[0, '10:00', 60, 0], [2, '10:00', 60, 0], [3, '10:00', 60, 0], [4, '10:00', 60, 0]];
test('types', async ({ browser }) => { test.setTimeout(560_000); const p = await phone(browser), s = steps(p, 'ty', 420), v = st(); await signIn(p, v.one); await p.getByTestId('v6-today').waitFor(); const a = ac(v.one), who = `user_id=(select id from auth.users where email='${v.one}')`;
  const prefs = (x: object) => sql(`update coach_persona set prefs=(prefs - 'teachingMode' - 'weekFrom' - 'coachType' - 'declaredCoachType') || '${JSON.stringify(x)}'::jsonb where ${who}`);
  say('prefs', sql(`select prefs from coach_persona where ${who}`).join(''));
  const see = async (n: string, more = true) => { await s(n + '-today', () => home(p), 700); if (more) { await s(n + '-glance', async () => { await menu(p, /Growth/); await p.waitForTimeout(1300); await b(p, /at a glance/i).first().click(); }, 2300); await s(n + '-opps', () => door(p, /expansion opp/i), 2300); } };
  prefs({}); plan(a, day); await see('nostudents');
  await s('added', async () => { await home(p); await b(p, /^Add Students/).click(); await p.getByLabel('Student names').fill('Mira S\nKabir Rao\nZoya Khan'); await b(p, 'Add these students').click(); }, 2500);
  await see('independent'); await s('set-independent', () => menu(p, /Settings/), 1500);
  prefs({ teachingMode: 'at_home' }); await see('home');
  prefs({}); plan(a, [[1, '18:30', 60, 0], [5, '09:00', 60, 0]]); await see('part'); await s('set-part', () => menu(p, /Settings/), 1500); say(await buttons(p));
  plan(a, [0, 1, 2, 3, 4, 5].flatMap(d => (['09:00', '11:00', '15:00', '17:00'] as const).map(t => [d, t, 60, 0] as W))); await see('full');
  plan(a, [[0, '10:00', 60, 0, 'City Hall'], [1, '10:00', 60, 0, 'Lake Club'], [2, '10:00', 60, 0, 'City Hall'], [3, '10:00', 60, 0, 'Lake Club']]); await see('places');
  plan(a, day); prefs({ weekFrom: 'photo' }); await see('timetable');
  prefs({}); await s('correct-part', async () => { await menu(p, /Settings/); await p.waitForTimeout(1200); await b(p, /Coach type/).click(); await p.waitForTimeout(500); await p.getByRole('radio', { name: /Part-time/ }).click(); }, 1800); say('prefs', sql(`select prefs from coach_persona where ${who}`).join('')); await see('corrected'); await p.reload(); await s('menu', async () => { await home(p); await b(p, 'Menu').first().click(); }, 800);
});
test('empty', async ({ browser }) => { test.setTimeout(200_000); const p = await phone(browser), s = steps(p, 'em', 480), mail = `rtr-pem${Date.now().toString(36)}@example.test`; await join(p, mail, 'Neel Shah', 'Chess', 'Male', null); keep({ em: mail }); const who = `user_id=(select id from auth.users where email='${mail}')`;
  for (const [n, x] of [['plain', {}], ['home', { teachingMode: 'at_home' }]] as const) { sql(`update coach_persona set prefs=(prefs-'teachingMode')||'${JSON.stringify(x)}'::jsonb where ${who}`); await s(n + '-today', () => home(p), 700); }
  await s('students', () => b(p, /Students$/).last().click(), 1000); await s('classes', () => b(p, /Classes$/).last().click(), 1000); await s('glance', async () => { await menu(p, /Growth/); await p.waitForTimeout(1300); await b(p, /at a glance/i).first().click(); }, 1500); await s('observe', () => door(p, /Smart schedule/), 1500); await s('opps', () => door(p, /expansion opp/i), 1500); });
