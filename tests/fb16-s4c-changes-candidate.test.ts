// FB16-S4c (D8, A5 #4, CP-A5; C9): changes a coach proposes to academy data wait for the owner and auto-approve after 24 hours, evaluated
// lazily and by time, never by a scheduled job. Validates supabase/candidates/202612161030_fb16_pending_changes.sql on a DISPOSABLE database.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, coach2, stranger, otherOwner, unconfirmed, anon, admin] = [1, 2, 3, 4, 5, 6, 7, 8].map(id);
const [academy, foreign, batchA, batchB, batchF, stuA, stuB, contactA] = [11, 12, 31, 32, 33, 21, 22, 41].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const propose = async (entity: string, entityId: string | null, action: string, patch: unknown, ac = academy) => (await one<{ r: string }>(`select public.propose_change($1,$2,$3,$4,$5::jsonb) r`, [ac, entity, entityId, action, JSON.stringify(patch)])).r;
const age = (cid: string, hours: number) => db.query(`update public.pending_changes set created_at = now() - make_interval(hours => $2) where id = $1`, [cid, hours]);
const batchRow = async (b: string) => one<{ name: string; room: string; capacity: number | null; archived_at: string | null }>(`select name,room,capacity,archived_at from public.batches where id=$1`, [b]);
const status = async (cid: string) => (await one<{ status: string }>(`select status from public.pending_changes where id=$1`, [cid])).status;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612161010_fb16_spaces', '202612161020_fb16_links_invites']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('alter table public.batches add column if not exists capacity integer check (capacity is null or capacity between 1 and 500)');
  await db.exec(readFileSync('supabase/candidates/202612161030_fb16_pending_changes.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e, c, a] of [[owner, 'o@example.test', true, false], [coach, 'c@example.test', true, false], [coach2, 'c2@example.test', true, false], [stranger, 's@example.test', true, false], [otherOwner, 'x@example.test', true, false], [unconfirmed, 'u@example.test', false, false], [anon, 'a@example.test', true, true], [admin, 'ad@example.test', true, false]] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,$4)', [u, e, c ? new Date().toISOString() : null, a]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy'),($3,$4,'Fictional Other')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name,room,capacity) values ($1,$2,'Fictional Clay','Room 1',10),($3,$2,'Fictional Chess','Room 2',10),($4,$5,'Fictional Far','Room 9',5)`, [batchA, academy, batchB, batchF, foreign]);
  await db.query(`insert into public.students(id,academy_id,name,age_years) values ($1,$3,'Fictional Tara',9),($2,$3,'Fictional Ravi',10)`, [stuA, stuB, academy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-5),($1,$4,$5,current_date-5)`, [academy, stuA, batchA, stuB, batchB]);
  await db.query(`insert into public.student_contacts(id,academy_id,student_id,name,phone) values ($1,$2,$3,'Fictional Parent','+910000000001')`, [contactA, academy, stuA]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.query(`select public.grant_staff_role($1,'c2@example.test','coach',array[$2]::uuid[])`, [academy, batchB]);
  await db.query(`select public.grant_staff_role($1,'ad@example.test','admin','{}'::uuid[])`, [academy]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('pure time rule (read-time truth, no clock setting)', () => {
  it('approves by time at 24 hours exactly, never before, and never for exempt or decided rows', async () => {
    const f = async (s: string, hoursAgo: number, exempt: boolean) => (await one<{ r: string }>(`select coach_private.change_status($1, timestamptz '2026-12-16 12:00+00' - make_interval(hours => $2::int), $3, timestamptz '2026-12-16 12:00+00') r`, [s, hoursAgo, exempt])).r;
    expect(await f('pending', 23, false)).toBe('pending');
    expect((await one<{ r: string }>(`select coach_private.change_status('pending', timestamptz '2026-12-15 12:00:01+00', false, timestamptz '2026-12-16 12:00+00') r`)).r).toBe('pending');
    expect((await one<{ r: string }>(`select coach_private.change_status('pending', timestamptz '2026-12-15 11:59:59+00', false, timestamptz '2026-12-16 12:00+00') r`)).r).toBe('approved');
    expect(await f('pending', 25, true)).toBe('pending'); expect(await f('rejected', 99, false)).toBe('rejected');
  });
});

describe('propose_change (fail closed)', () => {
  it('lets a coach propose for a class they are assigned to, and nothing applies yet', async () => {
    await as(coach); const cid = await propose('batch', batchA, 'update', { name: 'Fictional Clay 2', capacity: 12 });
    await db.exec('reset role');
    expect((await batchRow(batchA)).name).toBe('Fictional Clay'); expect(await status(cid)).toBe('pending');
  });
  it('refuses: unassigned class, other academy, student of another batch, owner, admin, stranger, unconfirmed, anonymous, anon role', async () => {
    await as(coach);
    expect(await err(`select public.propose_change($1,'batch',$2,'update','{"name":"X"}')`, [academy, batchB])).toMatch(/Not available/);
    expect(await err(`select public.propose_change($1,'batch',$2,'update','{"name":"X"}')`, [foreign, batchF])).toMatch(/Not available/);
    expect(await err(`select public.propose_change($1,'student',$2,'update','{"name":"X"}')`, [academy, stuB])).toMatch(/Not available/);
    for (const u of [owner, admin, stranger, unconfirmed, anon]) { await as(u); expect(await err(`select public.propose_change($1,'batch',$2,'update','{"name":"X"}')`, [academy, batchA])).toMatch(/Not available/); }
    await db.exec('reset role; set role anon'); expect(await err(`select public.propose_change($1,'batch',$2,'update','{"name":"X"}')`, [academy, batchA])).toMatch(/permission denied/i);
  });
  it('allows only listed fields with valid values', async () => {
    await as(coach);
    for (const bad of [{ monthly_fee_paise: 1 }, { name: '' }, { capacity: 0 }, { capacity: 501 }, { room: 'x'.repeat(101) }, { name: 5 }, {}, { archived_at: 'now' }])
      expect(await err(`select public.propose_change($1,'batch',$2,'update',$3::jsonb)`, [academy, batchA, JSON.stringify(bad)])).toMatch(/Invalid change|Not available/);
    expect(await err(`select public.propose_change($1,'fees',$2,'update','{"name":"X"}')`, [academy, batchA])).toMatch(/Invalid change|Not available/);
    expect(await err(`select public.propose_change($1,'student',$2,'update','{"age_years":121}')`, [academy, stuA])).toMatch(/Invalid change/);
  });
  it('a newer proposal for the same item withdraws the older one', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 5' }); const b = await propose('batch', batchA, 'update', { room: 'Room 6' });
    await db.exec('reset role'); expect(await status(a)).toBe('withdrawn'); expect(await status(b)).toBe('pending');
  });
});

describe('owner decides; a coach never approves their own change', () => {
  it('approve applies the patch; reject keeps the base; a decided change cannot be decided again', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 7', capacity: 20 }); const s = await propose('student', stuA, 'update', { name: 'Fictional Tara Rao' });
    await as(owner);
    await db.query(`select public.decide_change($1,true)`, [a]); await db.query(`select public.decide_change($1,false)`, [s]);
    await db.exec('reset role');
    expect(await batchRow(batchA)).toMatchObject({ room: 'Room 7', capacity: 20 }); expect((await one(`select name from public.students where id=$1`, [stuA])).name).toBe('Fictional Tara');
    expect(await status(a)).toBe('approved'); expect(await status(s)).toBe('rejected');
    await as(owner); expect(await err(`select public.decide_change($1,true)`, [a])).toMatch(/no longer open/i);
  });
  it('the proposer, another coach, admin, stranger, unconfirmed and anonymous cannot decide', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 8' });
    for (const u of [coach, coach2, admin, stranger, otherOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.decide_change($1,true)`, [a])).toMatch(/Not available/); }
    await db.exec('reset role'); expect(await status(a)).toBe('pending'); expect((await batchRow(batchA)).room).toBe('Room 1');
  });
});

describe('24-hour lazy approval', () => {
  it('settle_pending with an explicit time applies at 24:01 and not at 23:59', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 9' }); await db.exec('reset role');
    const t0 = (await one<{ t: string }>(`select created_at::text t from public.pending_changes where id=$1`, [a])).t;
    await db.query(`select coach_private.settle_pending($1, $2::timestamptz + interval '23 hours 59 minutes')`, [academy, t0]);
    expect(await status(a)).toBe('pending'); expect((await batchRow(batchA)).room).toBe('Room 1');
    await db.query(`select coach_private.settle_pending($1, $2::timestamptz + interval '24 hours 1 minute')`, [academy, t0]);
    expect(await status(a)).toBe('approved'); expect((await batchRow(batchA)).room).toBe('Room 9');
    expect(await one(`select auto from public.pending_changes where id=$1`, [a])).toEqual({ auto: true });
  });
  it('a read after 24 hours settles through the public wrapper (POST) for the owner and the coach', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 3' }); await db.exec('reset role'); await age(a, 25);
    await as(coach); const rows = (await one<{ r: { id: string; status: string }[] }>(`select public.list_pending_changes($1) r`, [academy])).r;
    expect(rows.find(x => x.id === a)?.status).toBe('approved'); await db.exec('reset role'); expect((await batchRow(batchA)).room).toBe('Room 3');
  });
  it('guardian phone is exempt: applies for the coach only after the owner confirms, never by time', async () => {
    await as(coach); const a = await propose('guardian_phone', contactA, 'update', { phone: '+910000000002' }); await db.exec('reset role'); await age(a, 72);
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect(await status(a)).toBe('pending'); expect((await one(`select phone from public.student_contacts where id=$1`, [contactA])).phone).toBe('+910000000001');
    await as(owner); await db.query(`select public.decide_change($1,true)`, [a]); await db.exec('reset role');
    expect((await one(`select phone from public.student_contacts where id=$1`, [contactA])).phone).toBe('+910000000002');
  });
  it('an owner edit made after the proposal wins: the stale change becomes superseded', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { name: 'Coach name' }); await db.exec('reset role');
    await db.query(`update public.batches set name='Owner name' where id=$1`, [batchA]); await age(a, 30);
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect(await status(a)).toBe('superseded'); expect((await batchRow(batchA)).name).toBe('Owner name');
  });
  it('settle_my_changes is refused for a stranger, unconfirmed and anonymous callers', async () => {
    for (const u of [stranger, unconfirmed, anon, otherOwner]) { await as(u); expect(await err(`select public.settle_my_changes($1)`, [academy])).toMatch(/Not available/); }
  });
});

describe('a new class: applies at once, the owner confirms (S4-D16)', () => {
  it('create makes the class for the coach immediately; reject archives it and removes it from the coach', async () => {
    await as(coach); const cid = await propose('batch', null, 'create', { name: 'Fictional New Batch', room: 'Room 4', capacity: 8 }); await db.exec('reset role');
    const nb = await one<{ id: string }>(`select id from public.batches where academy_id=$1 and name='Fictional New Batch'`, [academy]);
    expect(nb).toBeTruthy(); expect((await one<{ b: string[] }>(`select batch_ids b from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).b).toContain(nb.id);
    await as(owner); await db.query(`select public.decide_change($1,false)`, [cid]); await db.exec('reset role');
    expect((await batchRow(nb.id)).archived_at).not.toBeNull();
    expect((await one<{ b: string[] }>(`select batch_ids b from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).b).not.toContain(nb.id);
    expect(await status(cid)).toBe('rejected');
  });
  it('after 24 hours with no answer the new class simply stays (auto-approved)', async () => {
    await as(coach); const cid = await propose('batch', null, 'create', { name: 'Fictional Auto Batch' }); await db.exec('reset role'); await age(cid, 25);
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect(await status(cid)).toBe('approved'); expect((await one(`select count(*)::int n from public.batches where name='Fictional Auto Batch' and archived_at is null`)).n).toBe(1);
  });
});

describe('QA #604 follow-ups', () => {
  it('a coach whose access is revoked has their open updates withdrawn, and a late settlement never applies them', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 5' });
    await db.exec('reset role'); await age(a, 30);
    await db.query(`update public.academy_staff set revoked_at = now() where user_id=$1 and revoked_at is null`, [coach]);
    expect(await status(a)).toBe('withdrawn');
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect((await batchRow(batchA)).room).toBe('Room 1'); expect(await status(a)).toBe('withdrawn');
  });
  it('apply time also requires an active coach grant (a change that slipped past withdrawal is not applied)', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 6' }); await db.exec('reset role'); await age(a, 30);
    await db.exec('alter table public.academy_staff disable trigger user'); await db.query(`update public.academy_staff set revoked_at = now() where user_id=$1 and revoked_at is null`, [coach]); await db.exec('alter table public.academy_staff enable trigger user');
    expect(await status(a)).toBe('pending');
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect((await batchRow(batchA)).room).toBe('Room 1'); expect(await status(a)).toBe('withdrawn');
  });
  it('the owner cannot reject a change that is already due by time: it settles as approved first', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 2' }); await db.exec('reset role'); await age(a, 25);
    await as(owner); const r = (await one<{ r: string }>(`select public.decide_change($1,false) r`, [a])).r; await db.exec('reset role');
    expect(r).toBe('approved'); expect(await status(a)).toBe('approved'); expect((await batchRow(batchA)).room).toBe('Room 2');
  });
  it('the verified-email rule holds for a coach grant on an unconfirmed account: propose, list and settle are refused', async () => {
    await db.query(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ($1,$2,'coach',array[$3]::uuid[],$4)`, [academy, unconfirmed, batchA, owner]);
    await as(unconfirmed);
    expect(await err(`select public.propose_change($1,'batch',$2,'update','{"room":"X"}')`, [academy, batchA])).toMatch(/Not available/);
    expect(await err(`select public.list_pending_changes($1)`, [academy])).toMatch(/Not available/);
    expect(await err(`select public.settle_my_changes($1)`, [academy])).toMatch(/Not available/);
  });
});

describe('class-access re-check at confirm and auto-approve time (S4c-10, independent review finding)', () => {
  const dropClass = (b: string) => db.query(`update public.academy_staff set batch_ids = array_remove(batch_ids, $2) where user_id=$1 and revoked_at is null`, [coach, b]);
  it('the owner confirming a batch change after the coach lost that class does not apply it (withdrawn)', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 11' }); await db.exec('reset role');
    await dropClass(batchA);
    await as(owner); const r = (await one<{ r: string }>(`select public.decide_change($1,true) r`, [a])).r; await db.exec('reset role');
    expect(r).toBe('withdrawn'); expect(await status(a)).toBe('withdrawn'); expect((await batchRow(batchA)).room).toBe('Room 1');
  });
  it('24-hour auto-approval re-checks the class: a change on a class the coach no longer teaches is withdrawn, not applied', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 12' }); await db.exec('reset role'); await age(a, 30);
    await dropClass(batchA);
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect(await status(a)).toBe('withdrawn'); expect((await batchRow(batchA)).room).toBe('Room 1');
  });
  it('a child who left the coach class (enrolment ended) is not changed by the coach proposal', async () => {
    await as(coach); const a = await propose('student', stuA, 'update', { name: 'Fictional Tara Z' }); await db.exec('reset role'); await age(a, 30);
    await db.query(`update public.enrolments set ends_on = current_date - 1 where student_id=$1`, [stuA]);
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect(await status(a)).toBe('withdrawn'); expect((await one(`select name from public.students where id=$1`, [stuA])).name).toBe('Fictional Tara');
  });
  it('a guardian phone change is not applied by the owner tap once the child left the coach class', async () => {
    await as(coach); const a = await propose('guardian_phone', contactA, 'update', { phone: '+910000000009' }); await db.exec('reset role');
    await db.query(`update public.enrolments set ends_on = current_date - 1 where student_id=$1`, [stuA]);
    await as(owner); const r = (await one<{ r: string }>(`select public.decide_change($1,true) r`, [a])).r; await db.exec('reset role');
    expect(r).toBe('withdrawn'); expect((await one(`select phone from public.student_contacts where id=$1`, [contactA])).phone).toBe('+910000000001');
  });
  it('an ended academy link blocks apply even if the grant row still looks active (fail closed)', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 13' }); await db.exec('reset role'); await age(a, 30);
    await db.query(`update public.academy_links set status='ended', ended_at=now() where academy_id=$1 and coach_user_id=$2 and status='active'`, [academy, coach]);
    await as(owner); await db.query(`select public.settle_my_changes($1)`, [academy]); await db.exec('reset role');
    expect(await status(a)).toBe('withdrawn'); expect((await batchRow(batchA)).room).toBe('Room 1');
  });
  it('a new proposal is also refused when the academy link has ended', async () => {
    await db.query(`update public.academy_links set status='ended', ended_at=now() where academy_id=$1 and coach_user_id=$2 and status='active'`, [academy, coach]);
    await as(coach); expect(await err(`select public.propose_change($1,'batch',$2,'update','{"room":"X"}')`, [academy, batchA])).toMatch(/Not available/);
  });
  it('control: a coach who still teaches the class is applied as before', async () => {
    await as(coach); const a = await propose('batch', batchA, 'update', { room: 'Room 14' });
    await as(owner); expect((await one<{ r: string }>(`select public.decide_change($1,true) r`, [a])).r).toBe('approved');
  });
});

describe('who can read what', () => {
  it('the owner sees every change of the academy, a coach only their own, others none; the table has no direct access', async () => {
    await as(coach); await propose('batch', batchA, 'update', { room: 'R1' }); await as(coach2); await propose('batch', batchB, 'update', { room: 'R2' });
    const n = async (u: string, ac = academy) => { await as(u); return (await one<{ r: unknown[] }>(`select public.list_pending_changes($1) r`, [ac]).catch(() => ({ r: null }))).r?.length ?? -1; };
    expect(await n(owner)).toBe(2); expect(await n(coach)).toBe(1); expect(await n(coach2)).toBe(1);
    await as(stranger); expect(await err(`select public.list_pending_changes($1)`, [academy])).toMatch(/Not available/);
    await as(unconfirmed); expect(await err(`select public.list_pending_changes($1)`, [academy])).toMatch(/Not available/);
    await as(owner); expect(await err(`select * from public.pending_changes`)).toMatch(/permission denied/i);
    await db.exec('reset role; set role anon'); expect(await err(`select public.list_pending_changes($1)`, [academy])).toMatch(/permission denied/i);
  });
});
