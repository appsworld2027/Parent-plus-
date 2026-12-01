// Disposable-database validation (PGlite, fictional data only) for DEF-B2/B3/B4/B12 and MS-10..14, MS-15..19.
// Loads supabase/candidates/202612010002_parent_messages_inbox.sql when present; nothing here touches a hosted database.
import { existsSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherParent, otherCoach, support] = [1, 2, 3, 4, 5].map(id);
const [academy, otherAcademy, stuA, stuB, stuC, famA, famB, childA, childB, childC, linkA, linkB, linkC, batch1, batch2] = [11, 12, 21, 22, 23, 51, 52, 61, 62, 63, 71, 72, 73, 81, 82].map(id);
const NEW = 'supabase/candidates/202612010002_parent_messages_inbox.sql';
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch (e) { if (process.env.SQLDEBUG) console.log(String((e as Error).message)); return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const send = (link: string, body = 'Hello from Fictional') => ok(`select public.send_family_message('${link}','${body}')`);
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate.sql', '202611290034_coach_plus_p5.sql', '202611300074_parent_messages.sql', '202612010001_independent_support_triage.sql']) {
    if (f.startsWith('202612')) { await db.exec('reset role'); await db.exec(`create table if not exists public.academy_assistants (academy_id uuid, user_id uuid, revoked_at timestamptz, expires_at timestamptz)`); }
    await db.exec(readFileSync('supabase/candidates/' + f, 'utf8'));
  }
  if (existsSync(NEW)) await db.exec(readFileSync(NEW, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherParent, 'q'], [otherCoach, 'o'], [support, 's']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  for (const [s, n] of [[stuA, 'Asha Fictional'], [stuB, 'Bala Fictional'], [stuC, 'Chitra Fictional']]) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, n]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam A'),($3,$4,'Other Parent','Fam B')`, [famA, parent, famB, otherParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Child A'),($3,$4,'Child B'),($5,$4,'Child C')`, [childA, famA, childB, famB, childC]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required');
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6),($7,$2,$8,$9,$10,$11),($12,$2,$13,$9,$14,$11)`, [linkA, academy, stuA, famA, childA, parent, linkB, stuB, famB, childB, otherParent, linkC, stuC, childC]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch 1'),($3,$2,'Fictional Batch 2')`, [batch1, academy, batch2]);
  // Asha: two batches. Bala: one batch. Chitra: never enrolled.
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-30),($1,$2,$4,current_date-30),($1,$5,$3,current_date-30)`, [academy, stuA, batch1, batch2, stuB]);
});
const endEnrol = (student: string, batch: string) => db.query(`select public.end_enrolment('${student}','${batch}', current_date - 1)`);

describe('DEF-B12 a disconnected parent cannot read old messages', () => {
  it('after the link ends the parent reads nothing, the coach still reads the history (MS-04)', async () => {
    await as(coach); expect(await send(linkA, 'Before disconnect')).toBe(true);
    await as(parent); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBe(1);
    await db.exec(`reset role; update public.parent_coach_links set active=false where id='${linkA}'`);
    try {
      await as(parent); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBe(0);
      await as(coach); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBe(1);
    } finally { await db.exec(`reset role; update public.parent_coach_links set active=true where id='${linkA}'`); }
  });
});

describe('DEF-B4 messaging closes when the child leaves every batch', () => {
  it('still open while one batch remains; closed for both sides once the last batch ends; earlier messages stay readable to the coach', async () => {
    await as(coach); await endEnrol(stuA, batch1);
    expect(await send(linkA, 'Still in batch 2')).toBe(true);
    await as(parent); expect(await send(linkA, 'Parent still ok')).toBe(true);
    await as(coach); await endEnrol(stuA, batch2);
    expect(await send(linkA, 'After leaving')).toBe(false);
    await as(parent); expect(await send(linkA, 'After leaving')).toBe(false);
    await as(coach); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBeGreaterThan(0);
  });
  it('a child who was never enrolled can still be messaged (not a regression)', async () => { await as(coach); expect(await send(linkC, 'Welcome')).toBe(true); });
  it('undoing a FUTURE end date keeps the thread open; re-enrolling in a batch reopens it', async () => {
    await db.exec(`reset role; update public.enrolments set ends_on=null where student_id='${stuA}' and batch_id='${batch2}'`);
    await as(coach); expect(await send(linkA, 'Back in batch 2')).toBe(true);
  });
  it('F2 a child whose only enrolment starts in the future stays messageable; an archived student is closed', async () => {
    await db.exec(`reset role; update public.enrolments set starts_on=current_date+5, ends_on=null where student_id='${stuB}'`);
    await as(coach); expect(await send(linkB, 'Future start')).toBe(true);
    await db.exec(`reset role; update public.enrolments set starts_on=current_date-30, ends_on=current_date-1 where student_id='${stuB}'`);
    await as(coach); expect(await send(linkB, 'Past only')).toBe(false);
    await db.exec(`reset role; update public.enrolments set ends_on=null where student_id='${stuB}'; update public.students set archived_at=now() where id='${stuB}'`);
    await as(coach); expect(await send(linkB, 'Archived')).toBe(false);
    await db.exec(`reset role; update public.students set archived_at=null where id='${stuB}'`);
  });
});

describe('DEF-B3 coach inbox, unread state, next action', () => {
  it('the coach sees one row per thread with unread count, newest message and open state; no other academy rows', async () => {
    await db.exec(`reset role; delete from public.family_messages; delete from public.family_thread_reads`);
    await db.exec(`insert into public.family_messages(link_id,academy_id,sender,sender_user,body,created_at) values ('${linkA}','${academy}','parent','${parent}','first',now()-interval '3 min'),('${linkA}','${academy}','parent','${parent}','second',now()-interval '2 min'),('${linkA}','${academy}','coach','${coach}','reply',now()-interval '1 min'),('${linkB}','${academy}','parent','${otherParent}','hi',now()-interval '1 min')`);
    await as(coach); const r = await rows('select * from public.list_message_inbox()');
    expect(r.map(x => x.student_name).sort()).toEqual(['Asha Fictional', 'Bala Fictional', 'Chitra Fictional']);
    const a = r.find(x => x.link_id === linkA)!; expect(Number(a.unread_count)).toBe(2); expect(a.last_body).toBe('reply'); expect(a.side).toBe('coach'); expect(a.thread_open).toBe(true);
    expect(Number(r.find(x => x.link_id === linkB)!.unread_count)).toBe(1);
    await as(otherCoach); expect(await rows('select * from public.list_message_inbox()')).toHaveLength(0);
  });
  it('marking a thread read clears only that thread, only for that side; a new parent message makes it unread again', async () => {
    await as(coach); expect(await ok(`select public.mark_family_thread_read('${linkA}')`)).toBe(true);
    let r = await rows('select * from public.list_message_inbox()'); expect(Number(r.find(x => x.link_id === linkA)!.unread_count)).toBe(0); expect(Number(r.find(x => x.link_id === linkB)!.unread_count)).toBe(1);
    await as(parent); r = await rows('select * from public.list_message_inbox()'); expect(r).toHaveLength(1); expect(Number(r[0].unread_count)).toBe(1); // the coach reply is still unread for the parent (coach actions reach families)
    await as(coach); await send(linkA, 'Coach again');
    await as(parent); await db.query(`select public.mark_family_thread_read('${linkA}')`); r = await rows('select * from public.list_message_inbox()'); expect(Number(r[0].unread_count)).toBe(0);
    await db.exec(`reset role; insert into public.family_messages(link_id,academy_id,sender,sender_user,body) values ('${linkA}','${academy}','parent','${parent}','new one')`);
    await as(coach); r = await rows('select * from public.list_message_inbox()'); expect(Number(r.find(x => x.link_id === linkA)!.unread_count)).toBe(1);
  });
  it('permission: strangers and anon cannot mark read or list; reading state is not writable directly', async () => {
    await as(otherParent); expect(await ok(`select public.mark_family_thread_read('${linkA}')`)).toBe(false);
    expect(await ok(`insert into public.family_thread_reads(link_id,side,last_read_at) values ('${linkA}','coach',now())`)).toBe(false);
    await as(coach); expect(await ok(`update public.family_thread_reads set last_read_at=now()`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await ok('select * from public.list_message_inbox()')).toBe(false); expect(await ok(`select public.mark_family_thread_read('${linkA}')`)).toBe(false);
  });
  it('a disconnected parent sees no row for that thread; a closed (all batches ended) thread shows thread_open=false to the coach', async () => {
    await db.exec(`reset role; update public.parent_coach_links set active=false where id='${linkA}'`);
    await as(parent); expect(await rows('select * from public.list_message_inbox()')).toHaveLength(0);
    await db.exec(`reset role; update public.parent_coach_links set active=true where id='${linkA}'; update public.enrolments set ends_on=current_date-1 where student_id='${stuA}'`);
    await as(coach); expect((await rows('select * from public.list_message_inbox()')).find(x => x.link_id === linkA)!.thread_open).toBe(false);
  });
  it('large data: only the newest 100 threads are returned, newest first', async () => {
    await as(coach); const r = await rows('select * from public.list_message_inbox()'); expect(r.length).toBeLessThanOrEqual(100);
    const t = r.map(x => x.last_at).filter(Boolean).map((x: string) => +new Date(x)); expect(t).toEqual([...t].sort((x, y) => y - x));
  });
});

describe('DEF-B2 reports reach independent support; receipt and duplicate-safe retries (MS-10, 12, 13, 14)', () => {
  const submit = (link: string, reason: string, key: string) => rows(`select * from public.submit_family_thread_report('${link}','${reason}','${key}')`);
  it('a parent report enters the independent queue with a reference; the reporter and the academy cannot read it back', async () => {
    await db.exec(`reset role; insert into coach_private.parent_support_operators(user_id) values ('${support}') on conflict do nothing`);
    await as(parent); const r = await submit(linkA, 'Fictional pressure to pay', id(900));
    expect(r).toHaveLength(1); expect(r[0].reference).toMatch(/^PP-[0-9A-F]{8}$/); expect(r[0].duplicate).toBe(false);
    await as(support); const q = await rows('select * from public.list_parent_support_reports()');
    expect(q.some(x => x.reason === 'Fictional pressure to pay')).toBe(true);
    for (const u of [coach, parent, otherCoach]) { await as(u); expect(await ok('select * from public.family_thread_reports')).toBe(false); expect(await ok('select * from public.list_parent_support_reports()')).toBe(false); }
  });
  it('retrying with the same request key stores one report and returns the same reference (MS-14)', async () => {
    await as(parent); const a = await submit(linkA, 'Fictional retry case', id(901)); const b = await submit(linkA, 'Fictional retry case', id(901));
    expect(b[0].reference).toBe(a[0].reference); expect(b[0].duplicate).toBe(true);
    await db.exec('reset role'); expect(Number((await rows(`select count(*) n from public.family_thread_reports where reason='Fictional retry case'`))[0].n)).toBe(1);
  });
  it('the same key from another user is a different report, not a leak of the first', async () => {
    await as(otherParent); const r = await submit(linkB, 'Fictional other family', id(901)); expect(r[0].duplicate).toBe(false);
  });
  it('invalid input and strangers store nothing; the hourly cap of 10 still applies', async () => {
    await as(parent); expect(await ok(`select * from public.submit_family_thread_report('${linkA}','   ','${id(902)}')`)).toBe(false);
    await as(otherParent); expect(await ok(`select * from public.submit_family_thread_report('${linkA}','x','${id(903)}')`)).toBe(false);
    await as(coach); let n = 0; for (let i = 0; i < 12; i++) if (await ok(`select * from public.submit_family_thread_report('${linkA}','cap ${i}','${id(1000 + i)}')`)) n++; expect(n).toBe(10);
  });
  it('a disconnected parent can still report (abuse after leaving) but cannot read the thread', async () => {
    await db.exec(`reset role; update public.parent_coach_links set active=false where id='${linkB}'`);
    await as(otherParent); expect(await ok(`select * from public.submit_family_thread_report('${linkB}','Fictional late report','${id(904)}')`)).toBe(true);
    expect((await rows(`select * from public.family_messages where link_id='${linkB}'`)).length).toBe(0);
  });
  it('F5 reusing a request key against a different link is refused with 42501', async () => {
    await as(otherParent); await submit(linkB, 'Fictional key reuse', id(950));
    try { await db.query(`select * from public.submit_family_thread_report('${linkC}','Fictional key reuse','${id(950)}')`); throw new Error('no error'); } catch (e: any) { expect(e.code).toBe('42501'); expect(e.message).toContain('Not available'); }
  });
});
