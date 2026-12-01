// G7 step 1 (ST-R1..R7): candidate 202611300079 on a disposable in-memory Postgres (PGlite). Never touches a hosted database.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, assistant, parent, stranger, anon, academy, foreign, batchA, batchB, batchF, stu1, stu2, stuB, sessA, sessB, sessF, sessOld, sessFar, sessX] = [1, 2, 3, 4, 5, 6, 11, 12, 31, 32, 33, 21, 22, 23, 51, 52, 53, 54, 55, 56].map(id);
let db: PGlite;
let current: string | null = null;
const asUser = (user: string | null) => (current = user, db.exec(`reset role; ${user ? `set request.jwt.claim.sub='${user}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`));
async function rejected(sql: string, params: unknown[], code?: string) {
  await db.exec('savepoint expected_error');
  try { await (code ? expect(db.query(sql, params)).rejects.toMatchObject({ code }) : expect(db.query(sql, params)).rejects.toBeTruthy()); }
  finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
const grant = (user = owner, email = 'assistant@example.test', batches: string[] = [batchA], days = 90, ac = academy) => db.query<{ g: string }>('select public.grant_assistant($1,$2,$3::uuid[],$4) as g', [ac, email, batches, days]);
const ctxOf = async (s: string) => { const who = current; await db.exec('reset role'); const r = (await db.query<{ c: string }>("select batch_id::text||'|'||to_char(starts_at at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')||'|'||to_char(ends_at at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')||'|'||status as c from public.class_sessions where id=$1", [s])).rows[0].c; await asUser(who); return r; };
const save = async (s: string, rev: number, marks: object[], ctx?: string) => db.query<{ r: number }>('select public.assistant_save_attendance($1,$2,$3,$4::jsonb) as r', [s, rev, ctx ?? await ctxOf(s), JSON.stringify(marks)]);
const mark = (s: string, status = 'present') => ({ student_id: s, status });
const both = [mark(stu1), mark(stu2, 'late')];
const grantId = async () => (await db.query<{ id: string }>('select id from public.academy_assistants limit 1')).rows[0].id;

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync(new URL('../supabase/candidates/202611290034_coach_plus_p5.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../supabase/candidates/202611300079_staff_assistant_attendance.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../supabase/candidates/202611300079_staff_assistant_attendance.sql', import.meta.url), 'utf8')); // safe to run twice
  await db.exec(readFileSync(new URL('../supabase/candidates/202611300081_assistant_first_marks_only.sql', import.meta.url), 'utf8'));
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values
    ($1,'owner@example.test',now(),false),($2,'other@example.test',now(),false),($3,'assistant@example.test',now(),false),
    ($4,'parent@example.test',now(),false),($5,'unverified@example.test',null,false),($6,'anon@example.test',now(),true)`, [owner, other, assistant, parent, stranger, anon]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreign, other, 'Fictional B']);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3),($4,$2,$5),($6,$7,$8)', [batchA, academy, 'Art Basics', batchB, 'Chess', batchF, foreign, 'Foreign']);
  await db.query('insert into public.students(id,academy_id,name,age_years) values($1,$2,$3,9),($4,$2,$5,10),($6,$2,$7,8),($8,$9,$10,7)', [stu1, academy, 'Tara', stu2, 'Ravi', stuB, 'Meena', id(24), foreign, 'Fx']);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,current_date-30),($1,$4,$3,current_date-30),($1,$5,$6,current_date-30)", [academy, stu1, batchA, stu2, stuB, batchB]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values
    ($1,$2,$3,now()-interval '1 hour',now()+interval '30 minutes'),($4,$2,$5,now()-interval '1 hour',now()+interval '30 minutes'),
    ($6,$7,$8,now()-interval '1 hour',now()+interval '30 minutes'),($9,$2,$3,now()-interval '10 days',now()-interval '10 days'+interval '1 hour'),
    ($10,$2,$3,now()+interval '3 days',now()+interval '3 days 1 hour')`, [sessA, academy, batchA, sessB, batchB, sessF, foreign, batchF, sessOld, sessFar]);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('ST-R5 only the owner grants; targets must be real verified accounts', () => {
  it.each([['other academy coach', other], ['parent', parent], ['the assistant themself', assistant]])('%s cannot grant', async (_n, u) => {
    await asUser(u); await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA]], '42501');
  });
  it('anon and signed-out callers cannot grant', async () => {
    await asUser(null); await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA]]);
  });
  it.each(['nobody@example.test', 'unverified@example.test', 'anon@example.test', 'owner@example.test', '   ', ''])('target %j gives the same generic refusal and no row', async email => {
    await asUser(owner); await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, email, [batchA]]);
    await db.exec('reset role'); expect((await db.query('select 1 from public.academy_assistants')).rows).toHaveLength(0);
  });
  it('email match ignores case and spaces', async () => { await asUser(owner); await grant(owner, '  Assistant@Example.TEST '); await db.exec('reset role'); expect((await db.query('select 1 from public.academy_assistants')).rows).toHaveLength(1); });
  it('a deleted or banned account cannot be granted', async () => {
    await db.query('update auth.users set deleted_at=now() where id=$1', [assistant]); await asUser(owner);
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA]]);
  });
});

describe('ST-R7 grant boundaries', () => {
  beforeEach(() => asUser(owner));
  it.each([[0], [366], [-1]])('days %i refused', async d => { await rejected('select public.grant_assistant($1,$2,$3::uuid[],$4)', [academy, 'assistant@example.test', [batchA], d], '22023'); });
  it.each([[1], [365]])('days %i accepted', async d => { await grant(owner, 'assistant@example.test', [batchA], d); });
  it('no batches, a duplicate batch, an archived batch, another academy batch and 51 batches are refused', async () => {
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', []], '22023');
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA, batchA]], '22023');
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchF]], '22023');
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', Array.from({ length: 51 }, (_, i) => id(900 + i))], '22023');
    await db.exec('reset role'); await db.query('update public.batches set archived_at=now() where id=$1', [batchB]); await asUser(owner);
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchB]], '22023');
  });
  it('a second active grant for the same person is refused; after removal a new one is allowed', async () => {
    await grant(); await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchB]], '22023');
    await db.query('select public.revoke_assistant($1)', [await grantId()]); await grant(owner, 'assistant@example.test', [batchB]);
  });
  it('the 21st active assistant is refused', async () => {
    await db.exec('reset role');
    for (let i = 0; i < 20; i++) { const u = id(2000 + i); await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())", [u, `a${i}@example.test`]); await db.query("insert into public.academy_assistants(academy_id,user_id,granted_by,expires_at) values($1,$2,$3,now()+interval '1 day')", [academy, u, owner]); }
    await asUser(owner); await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA]], '22023');
  });
});

describe('ST-R1 assistant sees and marks only assigned batches', () => {
  beforeEach(async () => { await asUser(owner); await grant(); await asUser(assistant); });
  const classes = async () => (await db.query<{ c: { id: string }[] }>("select public.assistant_classes(now()-interval '4 days', now()+interval '2 days') as c")).rows[0].c;
  it('lists only classes of the assigned batch inside the window; unassigned, foreign and out-of-window classes are absent', async () => {
    const ids = (await classes()).map(x => x.id); expect(ids).toEqual([sessA]);
  });
  it('class rows carry no fee or contact fields', async () => {
    const row = (await classes())[0] as Record<string, unknown>; expect(Object.keys(row).sort()).toEqual(['attendance_revision', 'batch_id', 'batch_name', 'ends_at', 'id', 'room', 'starts_at', 'status']);
  });
  it('the window itself is capped at 14 days', async () => { await rejected("select public.assistant_classes(now()-interval '30 days', now())", [], '22023'); });
  it('opens the roster of an assigned class: names and marks only', async () => {
    const r = (await db.query<{ r: any }>('select public.assistant_class_roster($1) as r', [sessA])).rows[0].r;
    expect(r.students.map((s: any) => s.name)).toEqual(['Ravi', 'Tara']); expect(Object.keys(r.students[0]).sort()).toEqual(['id', 'mark', 'name']);
    expect(r.revision).toBe(0); expect(r.context).toBe(await ctxOf(sessA));
  });
  it.each([['unassigned batch', sessB], ['foreign academy', sessF], ['unknown class', id(999)]])('roster of %s is unavailable', async (_n, s) => { await rejected('select public.assistant_class_roster($1)', [s], '42501'); });
  it('saves attendance for the assigned class and bumps the revision; history names the assistant', async () => {
    expect((await save(sessA, 0, both)).rows[0].r).toBe(1);
    await db.exec('reset role'); const h = await db.query<{ changed_by: string; new_status: string }>('select changed_by,new_status from public.attendance_history where session_id=$1 order by student_id', [sessA]);
    expect(h.rows.map(x => [x.changed_by, x.new_status])).toEqual([[assistant, 'present'], [assistant, 'late']]);
  });
  it('DEF-B1 (D-15) the assistant saves FIRST marks only: any later save, even with the right revision, is refused and changes nothing', async () => {
    await save(sessA, 0, both);
    await rejected('select public.assistant_save_attendance($1,1,$2,$3::jsonb)', [sessA, await ctxOf(sessA), JSON.stringify([mark(stu1, 'absent'), mark(stu2, 'absent')])], '22023');
    await rejected('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sessA, await ctxOf(sessA), JSON.stringify(both)], '22023');
    await db.exec('reset role'); const m = await db.query<{ status: string }>('select status from public.attendance where session_id=$1 order by student_id', [sessA]); expect(m.rows.map(x => x.status)).toEqual(['present', 'late']);
    expect((await db.query<{ n: number }>('select attendance_revision n from public.class_sessions where id=$1', [sessA])).rows[0].n).toBe(1);
  });
  it('DEF-B1 marks saved earlier by the coach also block the assistant', async () => {
    await db.exec('reset role'); await db.query("insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values($1,$2,$3,$4,'absent')", [academy, sessA, stu1, batchA]); await asUser(assistant);
    await rejected('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sessA, await ctxOf(sessA), JSON.stringify(both)], '22023');
  });
  it('a stale revision saves nothing', async () => {
    await rejected('select public.assistant_save_attendance($1,5,$2,$3::jsonb)', [sessA, await ctxOf(sessA), JSON.stringify(both)], '40001');
  });
  it.each([['unassigned batch', sessB], ['foreign academy', sessF]])('saving for %s is unavailable and writes nothing', async (_n, s) => {
    await rejected('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [s, 'x', JSON.stringify(both)], '42501');
    await db.exec('reset role'); expect((await db.query('select 1 from public.attendance where session_id=$1', [s])).rows).toHaveLength(0);
  });
});

describe('ST-R6 fail closed on bad saves (each saves nothing)', () => {
  beforeEach(async () => { await asUser(owner); await grant(); await asUser(assistant); });
  const none = async () => { await db.exec('reset role'); const n = (await db.query('select 1 from public.attendance')).rows.length; await asUser(assistant); return n; };
  const bad = async (marks: unknown, code: string, s = sessA, rev = 0, ctx?: string) => { await rejected('select public.assistant_save_attendance($1,$2,$3,$4::jsonb)', [s, rev, ctx ?? await ctxOf(s), JSON.stringify(marks)], code); expect(await none()).toBe(0); };
  it('partial roster, repeated student, unknown status, non-array, empty, 501 entries', async () => {
    await bad([mark(stu1)], '40001'); await bad([mark(stu1), mark(stu1)], '22023'); await bad([mark(stu1), mark(stu2, 'sick')], '22023');
    await bad({ a: 1 }, '22023'); await bad([], '22023'); await bad(Array.from({ length: 501 }, () => mark(stu1)), '22023');
  });
  it('a student of another batch is refused', async () => { await bad([mark(stu1), mark(stuB)], '22023'); });
  it('changed class context is refused', async () => { await bad(both, '40001', sessA, 0, `${batchA}|2020-01-01T00:00:00.000Z|2020-01-01T01:00:00.000Z|scheduled`); });
  it('a cancelled class is refused', async () => { await db.exec('reset role'); await db.query("update public.class_sessions set status='cancelled' where id=$1", [sessA]); await asUser(assistant); await bad(both, '22023'); });
  it('a class 10 days ago and one 3 days ahead are outside the marking window', async () => {
    await bad(both, '22023', sessOld); await bad(both, '22023', sessFar);
  });
  it('an expired grant sees and saves nothing', async () => {
    await db.exec("reset role; update public.academy_assistants set expires_at=now()-interval '1 second'"); await asUser(assistant);
    expect((await db.query<{ c: unknown[] }>("select public.assistant_classes(now()-interval '1 day', now()+interval '1 day') as c")).rows[0].c).toEqual([]);
    await rejected('select public.assistant_class_roster($1)', [sessA], '42501'); await bad(both, '42501');
  });
  it('an archived or removed batch assignment stops access', async () => {
    await db.exec('reset role'); await db.query('update public.batches set archived_at=now() where id=$1', [batchA]); await asUser(assistant);
    await rejected('select public.assistant_class_roster($1)', [sessA], '42501');
  });
  it('an unenrolled-since student is refused (enrolment ended before today)', async () => {
    await db.exec('reset role'); await db.query("update public.enrolments set ends_on=current_date-2 where student_id=$1", [stu2]); await asUser(assistant);
    await bad(both, '22023');
  });
});

describe('ST-R8 assistant_my_access tells the app which screen to show', () => {
  const mine = async () => (await db.query<{ a: any }>('select public.assistant_my_access() as a')).rows[0].a;
  it('is null for owner, parent, other coach and anon-less strangers; names the academy and batches for an active assistant', async () => {
    await asUser(owner); await grant(owner, 'assistant@example.test', [batchA, batchB]);
    for (const u of [owner, parent, other]) { await asUser(u); expect(await mine()).toBeNull(); }
    await asUser(assistant); const a = await mine(); expect(a.academy_name).toBe('Fictional A'); expect(a.batches.map((b: any) => b.name).sort()).toEqual(['Art Basics', 'Chess']); expect(Object.keys(a).sort()).toEqual(['academy_id', 'academy_name', 'batches', 'expires_at']);
  });
  it('is null after removal or expiry', async () => {
    await asUser(owner); await grant(); await db.query('select public.revoke_assistant($1)', [await grantId()]); await asUser(assistant); expect(await mine()).toBeNull();
    await db.exec("reset role; update public.academy_assistants set revoked_at=null, expires_at=now()-interval '1 second'"); await asUser(assistant); expect(await mine()).toBeNull();
  });
  it('anon cannot call it', async () => { await asUser(null); await rejected('select public.assistant_my_access()', []); });
});

describe('review fixes (F1 two academies, F3 roster window, banned)', () => {
  it('F1 an assistant of two academies can save in each; the log names the right grant', async () => {
    await asUser(owner); await grant(); await asUser(other);
    await db.query('select public.grant_assistant($1,$2,$3::uuid[],90)', [foreign, 'assistant@example.test', [batchF]]);
    await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3)', [id(25), foreign, 'Fy']);
    await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,current_date-30)", [foreign, id(25), batchF]);
    await asUser(assistant);
    expect((await save(sessA, 0, both)).rows[0].r).toBe(1); expect((await save(sessF, 0, [mark(id(25))])).rows[0].r).toBe(1);
    await db.exec('reset role'); const l = await db.query<{ academy_id: string; assistant_id: string }>("select l.academy_id,l.assistant_id from public.academy_assistant_log l where action='attendance_saved'");
    for (const r of l.rows) expect((await db.query('select 1 from public.academy_assistants where id=$1 and academy_id=$2', [r.assistant_id, r.academy_id])).rows).toHaveLength(1);
  });
  it('F3 a roster outside the -3 day / +1 day window is unavailable', async () => {
    await asUser(owner); await grant(); await asUser(assistant);
    await rejected('select public.assistant_class_roster($1)', [sessOld], '22023'); await rejected('select public.assistant_class_roster($1)', [sessFar], '22023');
  });
  it('a banned account cannot be granted', async () => {
    await db.query("update auth.users set banned_until=now()+interval '1 day' where id=$1", [assistant]); await asUser(owner);
    await rejected('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA]]);
  });
});

describe('ST-R3 removal ends access on the next request', () => {
  it('owner removes; list, roster and save all fail on the next call; a second removal and a stranger removal are refused', async () => {
    await asUser(owner); await grant(); const g = await grantId();
    await asUser(assistant); await db.query('select public.assistant_class_roster($1)', [sessA]);
    await asUser(other); await rejected('select public.revoke_assistant($1)', [g], '42501');
    await asUser(assistant); await rejected('select public.revoke_assistant($1)', [g], '42501');
    await asUser(owner); expect((await db.query<{ r: boolean }>('select public.revoke_assistant($1) as r', [g])).rows[0].r).toBe(true);
    await rejected('select public.revoke_assistant($1)', [g], '22023');
    await asUser(assistant);
    expect((await db.query<{ c: unknown[] }>("select public.assistant_classes(now()-interval '1 day', now()+interval '1 day') as c")).rows[0].c).toEqual([]);
    await rejected('select public.assistant_class_roster($1)', [sessA], '42501'); await rejected('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sessA, await ctxOf(sessA), JSON.stringify(both)], '42501');
  });
});

describe('ST-R2 an assistant has no access to anything else', () => {
  beforeEach(async () => { await asUser(owner); await grant(); await asUser(assistant); });
  it.each(['students', 'student_contacts', 'batches', 'enrolments', 'class_sessions', 'attendance', 'fee_invoices', 'fee_payments', 'observations', 'academies', 'academy_assistants', 'academy_assistant_batches', 'academy_assistant_log'])('table %s returns no rows to the assistant (or is denied)', async t => {
    await db.exec('savepoint s'); try { const r = await db.query(`select * from public.${t}`); expect(r.rows).toHaveLength(0); } catch (e: any) { expect(e.code).toBe('42501'); } finally { await db.exec('rollback to savepoint s; release savepoint s'); }
  });
  it('the owner-only save path and owner functions are refused', async () => {
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [sessA, await ctxOf(sessA), JSON.stringify(both)], '42501');
    await rejected('select public.list_assistants($1)', [academy], '42501');
    await rejected("insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values($1,$2,$3,$4,'present')", [academy, sessA, stu1, batchA]);
  });
  it('anon cannot call any assistant function', async () => {
    await asUser(null);
    for (const q of ["select public.assistant_classes(now(),now())", `select public.assistant_class_roster('${sessA}')`, `select public.assistant_save_attendance('${sessA}',0,'x','[]'::jsonb)`]) await rejected(q, []);
  });
  it('a person with no grant (parent, other coach) sees an empty class list and no rosters', async () => {
    for (const u of [parent, other]) { await asUser(u); expect((await db.query<{ c: unknown[] }>("select public.assistant_classes(now()-interval '1 day', now()+interval '1 day') as c")).rows[0].c).toEqual([]); await rejected('select public.assistant_class_roster($1)', [sessA], '42501'); }
  });
});

describe('ST-R4 audit log is append-only', () => {
  it('records grant, attendance save and removal with the actor; nobody can edit or delete it', async () => {
    await asUser(owner); await grant(); const g = await grantId(); await asUser(assistant); await save(sessA, 0, both); await asUser(owner); await db.query('select public.revoke_assistant($1)', [g]);
    const rows = (await db.query<{ action: string; actor: string }>('select action,actor from public.academy_assistant_log order by id')).rows;
    expect(rows.map(r => [r.action, r.actor])).toEqual([['granted', owner], ['attendance_saved', assistant], ['revoked', owner]]);
    await rejected('update public.academy_assistant_log set action=\'x\'', []); await rejected('delete from public.academy_assistant_log', []);
    await db.exec('reset role'); await rejected("update public.academy_assistant_log set action='granted'", [], undefined); await rejected('delete from public.academy_assistant_log', []); await rejected('truncate public.academy_assistant_log', []);
  });
  it('the owner can list assistants with batch names and status; another coach cannot', async () => {
    await asUser(owner); await grant(owner, 'assistant@example.test', [batchA, batchB]);
    const l = (await db.query<{ l: any[] }>('select public.list_assistants($1) as l', [academy])).rows[0].l;
    expect(l).toHaveLength(1); expect(l[0].email).toBe('assistant@example.test'); expect(l[0].batches.map((b: any) => b.name).sort()).toEqual(['Art Basics', 'Chess']); expect(l[0].status).toBe('active');
    await asUser(other); await rejected('select public.list_assistants($1)', [academy], '42501');
  });
});
