// QA-DEF-14003, candidate 202612252500 on a DISPOSABLE in-memory database only. Fictional data only.
// A coach who asked to join and then joined by an invite waits for nobody. JOIN_RED=1 leaves the candidate out and shows the fault.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherCoach, otherOwner] = [1, 2, 3, 4].map(id), [academy, foreign, own, otherOwn] = [11, 12, 13, 14].map(id);
// ORDER_RED=1 leaves 202612252700 out: the owner's yes then locks the request before the academy.
const ORDER = '202612252700_v6_decide_request_lock_order', NAME = '202612252500_v6_join_closes_request', red = !!process.env.JOIN_RED;
const sql = (name: string) => readFileSync(`supabase/candidates/${name}.sql`, 'utf8');
/** Only that function of a file whose other parts need tables this test does not have. */
const decideOf = (name: string) => /create or replace function public\.decide_academy_link_request[\s\S]*?\nend \$\$;/.exec(sql(name))![0];
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
async function run(u: string, q: string, params: unknown[] = []): Promise<any> {
  await as(u); await db.exec('savepoint s');
  try { const r = await db.query<any>(q, params); await db.exec('release savepoint s'); return Object.values(r.rows[0] ?? {})[0] ?? null; }
  catch (e: any) { await db.exec('rollback to savepoint s; release savepoint s'); return `error ${e.code}`; }
}
const ask = (u: string, name = 'Fictional Clay Studio', area = 'Fictional Area One') => run(u, 'select public.request_academy_link($1,$2)', [name, area]);
const mine = (u: string) => run(u, 'select public.my_academy_link_requests()');
const waiting = (u: string, a: string) => run(u, 'select public.list_academy_link_requests($1)', [a]);
const admin = async (q: string, params: unknown[] = []) => { await db.exec('reset role'); return (await db.query<any>(q, params)).rows; };
const requests = () => admin('select academy_id, coach_user_id, status, decided_by, decided_at is not null as decided from public.academy_link_requests order by academy_id, coach_user_id');
async function joinByInvite(u: string) {
  const made = await run(owner, 'select public.create_coach_invite($1, null)', [academy]), token = typeof made === 'string' ? made : made?.token;
  expect(token).toMatch(/^[0-9a-f]{64}$/); const joined = await run(u, 'select public.accept_coach_invite($1)', [token]); expect(String(joined)).not.toMatch(/^error/);
}
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(sql(f));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherCoach, 'd'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Fictional Far Studio'),($5,$6,'Fictional Coach Own'),($7,$8,'Fictional Other Own')`, [academy, owner, foreign, otherOwner, own, coach, otherOwn, otherCoach]);
  for (const f of ['202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161021_fb16_accept_invite_class_recheck', '202612211000_onboarding_v2', '202612231310_v6_academy_link_requests']) await db.exec(sql(f));
  if (!red) { await db.exec(sql(NAME)); await db.exec(sql(NAME)); } // replay must be safe
  if (!red && !process.env.ORDER_RED) {
    await expect(db.exec(sql(ORDER))).rejects.toThrow('nothing applied'); await db.exec('rollback'); // the limit of thirty (202612252000) comes first
    await db.exec(decideOf('202612252000_v6_review_small_limits')); await db.exec(sql(ORDER)); await db.exec(sql(ORDER));
  }
  await as(owner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area One')`); await as(otherOwner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area Two')`);
}, 120000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

it('joining by an invite closes that coach’s request at that academy, and nobody else’s', async () => {
  await ask(coach); await ask(coach, 'Fictional Far Studio', 'Fictional Area Two'); await ask(otherCoach);
  await joinByInvite(coach);
  expect(await requests()).toEqual([{ academy_id: academy, coach_user_id: coach, status: 'approved', decided_by: owner, decided: true }, { academy_id: academy, coach_user_id: otherCoach, status: 'pending', decided_by: null, decided: false }, { academy_id: foreign, coach_user_id: coach, status: 'pending', decided_by: null, decided: false }]);
  expect(await mine(coach)).toEqual([{ academy_name: 'Fictional Far Studio', area: 'Fictional Area Two' }]); expect(await waiting(owner, academy)).toHaveLength(1);
});
it('after unlinking, nothing is waiting and the coach may ask again', async () => {
  await ask(coach); await joinByInvite(coach);
  const [{ id: link }] = await admin('select id from public.academy_links where coach_user_id = $1', [coach]); expect(await run(coach, 'select public.end_academy_link($1)', [link])).toBe(true);
  expect(await mine(coach)).toEqual([]); expect(await ask(coach)).toBe('requested'); expect(await waiting(owner, academy)).toHaveLength(1);
});
it('the owner’s own yes and no work as before', async () => {
  await ask(coach); await ask(otherCoach); const rows = await waiting(owner, academy);
  expect(await run(owner, 'select public.decide_academy_link_request($1,true)', [rows[0].id])).toBe(true); expect(await run(owner, 'select public.decide_academy_link_request($1,false)', [rows[1].id])).toBe(true);
  expect((await requests()).map(r => [r.status, r.decided_by]).sort()).toEqual([['approved', owner], ['declined', owner]]);
});
it('an ended place at the academy closes nothing', async () => {
  await ask(coach); await admin(`insert into public.academy_staff(academy_id,user_id,role,granted_by,revoked_at) values ($1,$2,'coach',$3,now())`, [academy, coach, owner]);
  expect((await requests())[0].status).toBe('pending');
});
it('a request left open by someone who joined before is closed when the file is applied; others stay', async () => {
  await ask(coach); await ask(otherCoach); await db.exec('reset role; alter table public.academy_staff disable trigger user');
  await admin(`insert into public.academy_staff(academy_id,user_id,role,granted_by) values ($1,$2,'coach',$3)`, [academy, coach, owner]); await db.exec('alter table public.academy_staff enable trigger user');
  if (!red) await db.exec(sql(NAME)); expect((await requests()).map(r => r.status)).toEqual(['approved', 'pending']);
});
it('nobody can call the trigger function', async () => {
  const rows = await admin(`select has_function_privilege(r, p.oid, 'execute') as may from pg_proc p cross join unnest(array['anon','authenticated']) r where p.proname = 'close_link_request_on_join'`);
  expect(rows).toEqual([{ may: false }, { may: false }]);
});
it('the owner’s answer takes the academy before the request, as joining does, so neither waits for the other (review P266)', async () => {
  await ask(coach); const [{ id: request }] = await waiting(owner, academy), locks = async () => (await admin(`select count(*)::int n from pg_locks where locktype = 'advisory' and ((classid::bigint << 32) | objid::bigint) = hashtextextended('${academy}', 161020)`))[0].n;
  await admin(`update public.academy_link_requests set status = 'declined', decided_at = now() where id = $1`, [request]);
  expect(await run(otherOwner, 'select public.decide_academy_link_request($1,true)', [request])).toBe('error 42501'); expect(await locks()).toBe(0); // a stranger locks nothing
  const body = (await admin(`select pg_get_functiondef('public.decide_academy_link_request(uuid,boolean)'::regprocedure) d`))[0].d as string;
  expect(body.indexOf('161020')).toBeGreaterThan(0); expect(body.indexOf('161020')).toBeLessThan(body.indexOf('for update')); expect(body.match(/161020/g)).toHaveLength(1);
  expect(await run(owner, 'select public.decide_academy_link_request($1,true)', [request])).toBe('error 22023');
});
