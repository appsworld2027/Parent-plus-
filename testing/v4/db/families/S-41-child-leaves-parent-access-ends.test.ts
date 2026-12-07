// S-41 Child leaves with an end date: parent access ends, history is kept, restore does not re-enable parent access.
// Disposable in-memory Postgres (PGlite) only. Sources: 05-scenarios.md S-41, 08-rules-states-data.md ("Parent link ... restore of child
// never re-approves"; "Enrolment ... Exited (end date, not before start, not before last recorded attendance)"), prototype v4 V.leave / A.leavedo.
// Fictional data only. Open part owned by P43 (families lane).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 3].map(id);
const [academy, otherAcademy, ria, batchClay, batchPaint, sess, family, child] = [11, 12, 21, 31, 32, 51, 61, 71].map(id);
const PARENT_EMAIL = 'ria.parent@example.test';
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
async function rejects(sql: string, args: unknown[], code: string) {
  await db.exec('savepoint e');
  try { await expect(db.query(sql, args)).rejects.toMatchObject({ code }); } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
}
// The real flow: coach invites the guardian email, parent claims, coach approves. Returns the active link id.
async function connect(): Promise<string> {
  await as(coach); const code = (await one<{ c: string }>('select public.issue_parent_link_invite($1,$2,$3) as c', [academy, ria, PARENT_EMAIL])).c;
  await as(parent); const req = (await one<{ r: string }>('select public.claim_parent_link($1,$2) as r', [code, child])).r;
  await as(coach); return (await one<{ l: string }>('select public.review_parent_connection_request($1,true) as l', [req])).l;
}
const parentSees = async () => { await as(parent); return (await db.query('select id,student_id,active from public.get_parent_coach_connections()')).rows; };
const linkActive = async (link: string) => { await db.exec('reset role'); return (await one<{ active: boolean }>('select active from public.parent_coach_links where id=$1', [link])).active; };
const endsOn = async (b = batchClay) => { await db.exec('reset role'); return (await one<{ d: string | null }>("select to_char(ends_on,'YYYY-MM-DD') d from public.enrolments where student_id=$1 and batch_id=$2", [ria, b])).d; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
  // V3 rules applied on parentplus-dev: left child ends access (1200) at the moment the end date is saved (1202).
  for (const f of ['202612051200_families_held_left.sql', '202612051202_left_ends_access_now.sql']) { await db.exec('reset role'); await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8')); }
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'coach'], [parent, PARENT_EMAIL.split('@')[0]], [otherCoach, 'other']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, e.includes('@') ? e : `${e}@example.test`]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Test')`, [ria, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay Juniors'),($3,$2,'Painting')`, [batchClay, academy, batchPaint]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2026-10-01')`, [academy, ria, batchClay]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,'2026-11-20T10:00Z','2026-11-20T11:00Z')`, [sess, academy, batchClay]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'present')`, [academy, sess, ria, batchClay]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Ria Parent','Ria family')`, [family, parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Ria Test')`, [child, family]);
});
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('S-41 child leaves: end date rules and history', () => {
  it('S-41 T1 Ria leaves Clay Juniors on 2026-11-30: the end date is stored on that enrolment only', async () => {
    await as(coach); await db.query('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-11-30']);
    expect(await endsOn()).toBe('2026-11-30');
  });
  it('S-41 T2 an end date before the start date (2026-09-30 vs start 2026-10-01) is refused and nothing changes', async () => {
    await as(coach); await rejects('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-09-30'], '22023');
    expect(await endsOn()).toBeNull();
  });
  it('S-41 T3 an end date before a class already marked (2026-11-19 vs a mark on 2026-11-20) is refused', async () => {
    await as(coach); await rejects('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-11-19'], '22023');
    expect(await endsOn()).toBeNull();
  });
  it('S-41 T4 history is kept after she leaves: the saved mark, the enrolment row and the student record all remain', async () => {
    await as(coach); await db.query('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-11-30']);
    await as(coach);
    expect((await db.query('select status from public.attendance where student_id=$1 and session_id=$2', [ria, sess])).rows).toEqual([{ status: 'present' }]);
    expect((await db.query('select 1 from public.enrolments where student_id=$1', [ria])).rows).toHaveLength(1);
    expect((await db.query('select 1 from public.students where id=$1 and archived_at is null', [ria])).rows).toHaveLength(1);
  });
  it('S-41 T5 another academy\'s coach cannot end her enrolment (X5)', async () => {
    await as(otherCoach); await rejects('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-11-30'], '42501');
    expect(await endsOn()).toBeNull();
  });
});

describe('S-41 parent access when the child leaves', () => {
  it('S-41 T6 after the only enrolment ends on 2026-11-30 the parent link is no longer active and the parent sees no connection', async () => {
    const link = await connect();
    expect(await parentSees()).toHaveLength(1);
    await as(coach); await db.query('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-11-30']);
    expect(await linkActive(link), 'parent_coach_links.active stays true after the child left').toBe(false);
    expect(await parentSees()).toHaveLength(0);
  });
  it('S-41 T7 leaving one of two batches keeps the parent connection (access ends only when no enrolment remains)', async () => {
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2026-10-01')`, [academy, ria, batchPaint]);
    const link = await connect();
    await as(coach); await db.query('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2026-11-30']);
    expect(await linkActive(link)).toBe(true);
    expect(await parentSees()).toHaveLength(1);
  });
  it('S-41 T8 a future end date (2099-01-31) has not ended access yet', async () => {
    const link = await connect();
    await as(coach); await db.query('select public.end_enrolment($1,$2,$3::date)', [ria, batchClay, '2099-01-31']);
    expect(await linkActive(link)).toBe(true);
  });
  it('S-41 T9 restore does not re-enable access: after disconnect, archive and restore the parent still sees nothing and restore reports 0 active connections', async () => {
    const link = await connect();
    await as(coach); await db.query('select public.disconnect_parent_link($1)', [link]);
    await db.query('select public.archive_student($1)', [ria]);
    const restored = await one<{ n: number }>('select public.restore_student($1) as n', [ria]);
    expect(restored.n).toBe(0);
    expect(await linkActive(link)).toBe(false);
    expect(await parentSees()).toHaveLength(0);
  });
  it('S-41 T10 restore needs a new invite: the old code no longer works, and a new claim only creates a pending request until the coach approves', async () => {
    await as(coach); const oldCode = (await one<{ c: string }>('select public.issue_parent_link_invite($1,$2,$3) as c', [academy, ria, PARENT_EMAIL])).c;
    await db.query('select public.archive_student($1)', [ria]);
    await db.query('select public.restore_student($1)', [ria]);
    await as(parent); await rejects('select public.claim_parent_link($1,$2)', [oldCode, child], '22023');
    await as(coach); const fresh = (await one<{ c: string }>('select public.issue_parent_link_invite($1,$2,$3) as c', [academy, ria, PARENT_EMAIL])).c;
    expect(fresh).not.toBe(oldCode);
    await as(parent); await db.query('select public.claim_parent_link($1,$2)', [fresh, child]);
    expect(await parentSees()).toHaveLength(0);
    await db.exec('reset role');
    expect((await db.query("select status from public.parent_connection_requests where student_id=$1 order by requested_at", [ria])).rows).toEqual([{ status: 'pending' }]);
  });
  it('S-41 T11 another parent (not the guardian) never sees Ria\'s connection (X5)', async () => {
    await connect();
    await as(otherCoach);
    expect((await db.query('select id from public.get_parent_coach_connections()')).rows).toHaveLength(0);
  });
});
