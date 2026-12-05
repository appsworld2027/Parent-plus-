// S-39 database legs: send once per key, per-child delivery rows, audience preview, failed-only retry. Disposable PGlite only; fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach] = [1, 2, 3, 4].map(id);
const [academy, otherAcademy, batch, family] = [11, 12, 31, 51].map(id);
const childOf = [52, 53].map(id);
const kids = [21, 22, 23, 24].map(id); // 21 and 22 connected; 23 and 24 not
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, unknown>[];
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const send = (key: string, text = 'Fictional: class moves to 5 pm') => rows(`select * from public.send_batch_announcement('${batch}', '${text}', '${key}')`);
const state = async () => Object.fromEntries((await rows('select student_id, state from public.announcement_deliveries')).map(r => [r.student_id, r.state]));

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611270026_class_announcements.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051320_announcement_delivery.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  for (const [i, k] of kids.entries()) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [k, academy, `Fictional Kid ${i + 1}`]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  for (const k of kids) await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, k, batch]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, parent]);
  for (const c of childOf) await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [c, family]);
  await db.exec('set session_replication_role = replica');
  for (const [n, k] of kids.slice(0, 2).entries()) await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7)`, [academy, k, family, childOf[n], parent, coach, id(61 + n)]);
  await db.exec('set session_replication_role = origin');
});

describe('S-39 announcement delivery (database)', () => {
  it('S-39 audience shows the connected count and names the unconnected children to the coach only', async () => {
    await as(coach);
    const a = await rows(`select * from public.announcement_audience('${batch}')`);
    expect(a.filter(r => r.connected).length).toBe(2);
    expect(a.filter(r => !r.connected).map(r => r.student_id).sort()).toEqual([kids[2], kids[3]]);
    await as(parent); expect(await ok(`select * from public.announcement_audience('${batch}')`)).toBe(false);
    await as(otherCoach); expect(await ok(`select * from public.announcement_audience('${batch}')`)).toBe(false);
  });
  it('S-39 send creates the inbox row and one queued row per connected child only', async () => {
    await as(coach);
    const r = await send(id(901));
    expect(r[0]).toMatchObject({ duplicate: false, recipients: 2 });
    expect(await state()).toEqual({ [kids[0]]: 'queued', [kids[1]]: 'queued' });
    await as(parent); expect((await rows('select body from public.get_parent_announcements()')).length).toBeGreaterThan(0);
  });
  it('S-39 the same key sends once: same announcement, no extra rows', async () => {
    await as(coach);
    const first = await rows(`select id from public.batch_announcements`);
    const again = await send(id(901));
    expect(again[0].duplicate).toBe(true); expect(again[0].announcement_id).toBe(first[0].id);
    expect((await rows('select * from public.batch_announcements')).length).toBe(1);
    expect((await rows('select * from public.announcement_deliveries')).length).toBe(2);
  });
  it('S-39 empty, over-long and unfilled {placeholder} messages are refused', async () => {
    await as(coach);
    expect(await ok(`select * from public.send_batch_announcement('${batch}', '  ', '${id(902)}')`)).toBe(false);
    expect(await ok(`select * from public.send_batch_announcement('${batch}', 'Hello {time}', '${id(903)}')`)).toBe(false);
    expect(await ok(`select * from public.send_batch_announcement('${batch}', '${'x'.repeat(501)}', '${id(904)}')`)).toBe(false);
  });
  it('S-39 a failed push leaves the parent inbox row readable; retry re-queues only failed rows', async () => {
    await as(coach);
    const aid = String((await rows('select id from public.batch_announcements'))[0].id);
    await db.query(`select public.record_announcement_delivery($1,$2,'sent')`, [aid, kids[0]]);
    await db.query(`select public.record_announcement_delivery($1,$2,'failed')`, [aid, kids[1]]);
    expect(await state()).toEqual({ [kids[0]]: 'sent', [kids[1]]: 'failed' });
    await as(parent); expect((await rows('select * from public.get_parent_announcements()')).length).toBeGreaterThan(0);
    await as(coach);
    expect((await rows(`select public.retry_failed_announcement('${aid}') as n`))[0].n).toBe(1);
    expect(await state()).toEqual({ [kids[0]]: 'sent', [kids[1]]: 'queued' });
    expect((await rows(`select public.retry_failed_announcement('${aid}') as n`))[0].n).toBe(0); // nothing failed now: delivered rows are never re-sent
  });
  it('S-39 a sent row cannot be set back to failed or queued; read is allowed', async () => {
    await as(coach);
    const aid = String((await rows('select id from public.batch_announcements'))[0].id);
    expect(await ok(`select public.record_announcement_delivery('${aid}','${kids[0]}','failed')`)).toBe(false);
    expect(await ok(`select public.record_announcement_delivery('${aid}','${kids[0]}','read')`)).toBe(true);
  });
  it('S-39 other coaches, parents and strangers cannot send, record, retry or read deliveries; direct writes are refused', async () => {
    const aid = (await (async () => { await as(coach); return String((await rows('select id from public.batch_announcements'))[0].id); })());
    for (const who of [otherCoach, parent, stranger]) {
      await as(who);
      expect(await ok(`select * from public.send_batch_announcement('${batch}', 'Intrusion', '${id(950)}')`)).toBe(false);
      expect(await ok(`select public.retry_failed_announcement('${aid}')`)).toBe(false);
      expect(await ok(`select public.record_announcement_delivery('${aid}','${kids[0]}','read')`)).toBe(false);
      expect((await rows('select * from public.announcement_deliveries')).length).toBe(0);
    }
    await as(coach);
    expect(await ok(`update public.announcement_deliveries set state='sent'`)).toBe(false);
  });
});
