// S-38 Parent message: the coach can block or report; a report opens a private case triaged independently of the academy. DISPOSABLE in-memory Postgres (PGlite). Fictional data only.
// Oracle: 05-scenarios.md S-38 (CP-H2, CP-M6), prototype v4 `thread` ("This conversation is blocked.", "No new messages either way.", "Reported · case opened", "Reported privately.", case "Reported conversation").
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';
import { blocked } from '../../helpers';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherParent, otherCoach, support] = [1, 2, 3, 4, 5].map(id);
const [academy, otherAcademy, stuA, stuB, famA, famB, childA, childB, linkA, linkB] = [11, 12, 21, 22, 51, 52, 61, 62, 71, 72].map(id);
let db: PGlite; let seq = 5000;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const rows = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows;
const ok = async (sql: string, args: unknown[] = []) => { try { await db.query(sql, args); return true; } catch { return false; } };
const send = (link: string, body = 'Fictional hello') => ok('select public.send_family_message($1,$2)', [link, body]);
const report = (link: string, reason: string, key = id(++seq)) => rows<{ reference: string; duplicate: boolean }>('select * from public.submit_family_thread_report($1,$2,$3)', [link, reason, key]);
const messageCount = async (link: string) => { await db.exec('reset role'); return Number((await rows<{ n: number }>('select count(*)::int n from public.family_messages where link_id=$1', [link]))[0].n); };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate.sql', '202611290034_coach_plus_p5.sql', '202611300074_parent_messages.sql', '202612010001_independent_support_triage.sql', '202612010002_parent_messages_inbox.sql', '202612051840_coach_report_opens_case.sql']) {
    if (f.startsWith('202612')) { await db.exec('reset role'); await db.exec('create table if not exists public.academy_assistants (academy_id uuid, user_id uuid, revoked_at timestamptz, expires_at timestamptz)'); }
    await db.exec(readFileSync('supabase/candidates/' + f, 'utf8'));
  }
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherParent, 'q'], [otherCoach, 'o'], [support, 's']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Asha'),($3,$2,'Fictional Bala')`, [stuA, academy, stuB]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam A'),($3,$4,'Other Parent','Fam B')`, [famA, parent, famB, otherParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Child A'),($3,$4,'Child B')`, [childA, famA, childB, famB]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required'); // disposable fixture only
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6),($7,$2,$8,$9,$10,$11)`, [linkA, academy, stuA, famA, childA, parent, linkB, stuB, famB, childB, otherParent]);
  await db.exec(`insert into coach_private.parent_support_operators(user_id) values ('${support}') on conflict do nothing`);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('S-38 block and report (database)', () => {
  it('S-38 T1 the coach blocks the thread: the parent can no longer send, the coach cannot send either, and no message is stored while blocked', async () => {
    await as(parent); expect(await send(linkA, 'Before block')).toBe(true);
    await as(coach); expect(await ok('select public.block_family_thread($1)', [linkA])).toBe(true);
    const before = await messageCount(linkA);
    await as(parent); expect(await send(linkA, 'Parent after block')).toBe(false);
    await as(coach); expect(await send(linkA, 'Coach after block')).toBe(false);
    expect(await messageCount(linkA)).toBe(before);
    expect((await rows<{ blocked_by: string }>('select blocked_by from public.family_thread_states where link_id=$1', [linkA]))[0].blocked_by).toBe('coach');
  });
  it('S-38 T2 only the coach who blocked can unblock; the parent cannot lift it; after unblock both can send again', async () => {
    await as(parent); expect(await ok('select public.unblock_family_thread($1)', [linkA])).toBe(false);
    await as(coach); expect(await ok('select public.unblock_family_thread($1)', [linkA])).toBe(true); expect(await send(linkA, 'Coach after unblock')).toBe(true);
    await as(parent); expect(await send(linkA, 'Parent after unblock')).toBe(true);
  });
  it('S-38 T3 blocking one family does not block another: Bala family thread still works while Asha family is blocked', async () => {
    await as(coach); await db.query('select public.block_family_thread($1)', [linkA]); expect(await send(linkB, 'Hello Bala family')).toBe(true);
    await as(otherParent); expect(await send(linkB, 'Reply')).toBe(true);
    await as(coach); await db.query('select public.unblock_family_thread($1)', [linkA]);
  });
  it('S-38 T4 reporting returns a reference PP-XXXXXXXX once; the same request key again returns the same reference and stores one report', async () => {
    await as(coach); const key = id(9001);
    const a = await report(linkA, 'Fictional message pressured me to waive the fee', key); const b = await report(linkA, 'Fictional message pressured me to waive the fee', key);
    expect(a[0].reference).toMatch(/^PP-[0-9A-F]{8}$/); expect(a[0].duplicate).toBe(false); expect(b[0].reference).toBe(a[0].reference); expect(b[0].duplicate).toBe(true);
    await db.exec('reset role'); expect(Number((await rows<{ n: number }>(`select count(*)::int n from public.family_thread_reports where request_key=$1`, [key]))[0].n)).toBe(1);
  });
  it('S-38 T5 the reported text is hidden from academy staff: the owner coach, the other academy coach and both parents cannot read the report table', async () => {
    for (const u of [coach, otherCoach, parent, otherParent]) { await as(u); expect(await ok('select * from public.family_thread_reports'), `user ${u}`).toBe(false); }
  });
  it('S-38 T6 the academy owner cannot open the independent triage queue (42501); neither can a parent', async () => {
    for (const u of [coach, parent, otherCoach]) { await as(u); expect(await ok('select * from public.list_parent_support_reports()'), `user ${u}`).toBe(false); }
  });
  it('S-38 T7 the reason must be 1 to 300 characters: blank and 301 refused, 300 accepted; a stranger to the thread cannot report it', async () => {
    await as(coach);
    expect(await ok('select * from public.submit_family_thread_report($1,$2,$3)', [linkA, '   ', id(9101)])).toBe(false);
    expect(await ok('select * from public.submit_family_thread_report($1,$2,$3)', [linkA, 'x'.repeat(301), id(9102)])).toBe(false);
    expect(await ok('select * from public.submit_family_thread_report($1,$2,$3)', [linkA, 'x'.repeat(300), id(9103)])).toBe(true);
    await as(otherParent); expect(await ok('select * from public.submit_family_thread_report($1,$2,$3)', [linkA, 'not my thread', id(9104)])).toBe(false);
  });
  it('S-38 T8 reporting does not delete or hide the thread: the coach and the parent can still read the earlier messages', async () => {
    await as(coach); const n = await messageCount(linkA); await as(coach);
    expect((await rows('select 1 from public.family_messages where link_id=$1', [linkA])).length).toBe(n);
    await as(parent); expect((await rows('select 1 from public.family_messages where link_id=$1', [linkA])).length).toBe(n);
  });
  it('S-38 T9 a report made by the COACH opens a private case that the independent support operator sees (and the owner never does)', async () => {
    await as(coach); await report(linkA, 'Fictional coach report: abusive tone from parent', id(9201));
    await as(support); const q = await rows<{ reason: string }>('select * from public.list_parent_support_reports()');
    expect(q.map(r => r.reason), 'list_parent_support_reports() only lists reports where reporter = parent, so a coach report never opens a case').toContain('Fictional coach report: abusive tone from parent');
  });
  it('S-38 T10 a parent report does reach the independent operator, which proves the queue works for parents (guard for T9)', async () => {
    await as(parent); await report(linkA, 'Fictional parent report: pressure to pay', id(9202));
    await as(support); expect((await rows<{ reason: string }>('select * from public.list_parent_support_reports()')).map(r => r.reason)).toContain('Fictional parent report: pressure to pay');
  });
});
