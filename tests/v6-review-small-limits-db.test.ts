// QA-DEF-14610 to 14612: supabase/candidates/202612252000_v6_review_small_limits.sql on a DISPOSABLE in-memory database. Fictional names only.
// LIMITS_RED=1 runs it without the file, to show what the database answers today.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { academy, hidden, mira, namesDatabase, owner, parent, shown } from './support/namesDatabase';

const FILE = '202612252000_v6_review_small_limits', id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let db: PGlite, token = '';
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset role; reset request.jwt.claim.sub; set role anon;');
const admin = async (q: string) => { await db.exec('reset role'); return (await db.query<Record<string, any>>(q)).rows; };
/** The answer of one call, or the code and words of its refusal. */
const call = async (u: string | null, q: string, p: unknown[] = []): Promise<unknown> => {
  await as(u); await db.exec('savepoint s');
  try { const r = await db.query<Record<string, unknown>>(`select ${q} r`, p); await db.exec('release savepoint s'); return r.rows[0].r; }
  catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; }
};
beforeAll(async () => {
  ({ db, token } = await namesDatabase(['202611300071_makeup_classes', '202612020010_enrolment_pause_resume', '202612051310_makeup_request_accept', '202612051320_announcement_delivery', '202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements', '202612211000_onboarding_v2', '202612231310_v6_academy_link_requests', '202612231980_v6_back_and_paused', '202612232140_v6_enquiry_limits',
    ...(process.env.LIMITS_RED === '1' ? [] : [FILE, FILE])])); // twice: re-runnable
  await db.exec('reset role');
}, 180_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('14610: a parent whose phone number somebody else used', () => {
  const PHONE = '9777700003', send = (name: string, text: string, phone = PHONE) => call(null, 'public.submit_page_enquiry($1,$2,$3,$4,$5)', [token, name, 6, phone, text]);
  const waiting = async () => (await admin(`select count(*)::int n from public.visitor_requests where coach_user_id='${owner}' and status='new'`))[0].n;
  const older = () => admin(`update public.visitor_requests set created_at = created_at - interval '9 days'`);
  it('gets through on the same day, and also when the junk has been waiting for days', async () => {
    for (const t of ['a', 'b', 'c']) expect(await send('Zed', t)).toBe(true);
    expect(await send('Asha', 'Is there a class on Saturday?', `+91${PHONE}`)).toBe(true);
    await older(); expect(await send('Asha', 'And on Sunday?')).toBe(true); expect(await waiting()).toBe(5);
  });
  it('one parent still has at most three a day and three waiting, however the name and number are written', async () => {
    for (const t of ['a', 'b', 'c']) expect(await send('Asha', t)).toBe(true);
    expect(await send(' ASHA ', 'd', `+91${PHONE}`)).toBe(false);
    await older(); expect(await send('Asha', 'e')).toBe(false);
  });
  it('one phone still cannot fill the list by changing the name: nine at most, a day and waiting', async () => {
    for (let i = 0; i < 9; i++) expect(await send(`Zed ${'abc'[i % 3]}`, `text ${i}`), String(i)).toBe(true);
    expect(await send('Zed d', 'one more')).toBe(false); await older(); expect(await send('Zed d', 'one more')).toBe(false); expect(await waiting()).toBe(9);
    expect(await send('Asha', 'Hello', '9888800004')).toBe(true);
  });
  it('taken off the list by the coach they still count for the day', async () => {
    for (let i = 0; i < 9; i++) await send(`Zed ${'abc'[i % 3]}`, `text ${i}`);
    await admin(`update public.visitor_requests set status='dismissed'`); expect(await send('Zed a', 'more')).toBe(false); expect(await send('Zed d', 'more')).toBe(false);
  });
});

describe('14611: a make-up for a cancelled class', () => {
  const S = id(301), ask = () => call(parent, 'public.request_makeup($1,$2)', [S, mira]);
  const cancelled = (batch: string) => admin(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ('${S}','${academy}','${batch}',now()-interval '3 days',now()-interval '3 days'+interval '1 hour','cancelled')`);
  const dates = (from: string, to: string) => admin(`update public.enrolments set starts_on=current_date${from}, ends_on=${to} where student_id='${mira}' and batch_id='${shown}'`);
  it('of a class the child is not in is refused, and nothing is stored', async () => {
    await cancelled(hidden); expect(await ask()).toMatch(/^22023 The child was not in this class/); expect(await admin('select 1 from public.makeup_requests')).toEqual([]);
  });
  it('of a class the child joined later, or had left before, is refused', async () => {
    await cancelled(shown); await dates('-1', 'null'); expect(await ask()).toMatch(/^22023 The child was not/);
    await dates('-90', 'current_date-10'); expect(await ask()).toMatch(/^22023 The child was not/);
  });
  it('of the child’s own class is stored, also after the child has left', async () => {
    await cancelled(shown); expect(await ask()).toMatch(/^[0-9a-f-]{36}$/); await admin('delete from public.makeup_requests'); await dates('-90', 'current_date-1'); expect(await ask()).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('14612: the owner approves a coach', () => {
  const coach = id(401), R = id(402);
  beforeEach(async () => {
    await admin(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ('${coach}','c@example.test',now(),false)`); await admin(`insert into public.profiles(id,display_name) values ('${coach}','Fictional Coach Two') on conflict do nothing`);
    await admin(`insert into public.academies(id,owner_id,name) values ('${id(403)}','${coach}','Fictional Own')`); await admin(`insert into public.academy_link_requests(id,academy_id,coach_user_id) values ('${R}','${academy}','${coach}')`);
  });
  const locks = async () => (await admin(`select count(*)::int n from pg_locks where locktype='advisory' and ((classid::bigint << 32) | objid::bigint) = hashtextextended('${academy}',161020)`))[0].n;
  it('counts the team under the lock that joining by invitation takes, so two at once cannot pass thirty', async () => {
    expect(await locks()).toBe(0); expect(await call(owner, 'public.decide_academy_link_request($1,true)', [R])).toBe(true); expect(await locks()).toBe(1);
  });
  it('a full team is still refused, and the request stays open', async () => {
    await admin(`insert into auth.users(id,email) select ('00000000-0000-0000-0001-'||lpad(i::text,12,'0'))::uuid, 'x'||i||'@example.test' from generate_series(1,30) i`);
    await admin(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) select '${academy}',('00000000-0000-0000-0001-'||lpad(i::text,12,'0'))::uuid,'coach','{}','${owner}' from generate_series(1,30) i`);
    expect(await call(owner, 'public.decide_academy_link_request($1,true)', [R])).toBe('P0409 Your team is full'); expect((await admin(`select status from public.academy_link_requests where id='${R}'`))[0].status).toBe('pending');
  });
});

it('visitors and users may call what they could call before, nothing more', async () => {
  const may = await admin(`select p.proname f, has_function_privilege('anon',p.oid,'execute') a, has_function_privilege('authenticated',p.oid,'execute') u, p.prosecdef and p.proconfig::text like '%search_path=%' safe from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('submit_page_enquiry','request_makeup','decide_academy_link_request') order by 1`);
  expect(may).toEqual([{ f: 'decide_academy_link_request', a: false, u: true, safe: true }, { f: 'request_makeup', a: false, u: true, safe: true }, { f: 'submit_page_enquiry', a: true, u: true, safe: true }]);
});
