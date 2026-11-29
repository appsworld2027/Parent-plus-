// Validates supabase/candidates/202611290035_trial_requests.sql on a DISPOSABLE in-memory database only (TR-01..12).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id);
const [academy, otherAcademy, student, batch, family, child] = [11, 12, 21, 31, 51, 52].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const log = (target: string, name = 'Fictional Trial Child', phone = '+910000000001', note = 'Heard about class') => ok(`select public.log_trial_request('${target}','${name}','${phone}','${note}')`);
const first = async () => (await rows('select id from public.trial_requests order by created_at, id limit 1'))[0].id as string;

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290035_trial_requests.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child')`, [student, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [child, family]);
});

describe('trial requests candidate', () => {
  it('TR-01 the owning coach logs a request; it starts as requested', async () => {
    await as(coach); expect(await log(batch)).toBe(true);
    expect((await rows('select status, child_name from public.trial_requests'))).toEqual([{ status: 'requested', child_name: 'Fictional Trial Child' }]);
  });
  it('TR-02 blank name, over-long text and bad phone are refused', async () => {
    await as(coach);
    expect(await log(batch, '   ')).toBe(false); expect(await log(batch, 'x'.repeat(81))).toBe(false);
    expect(await log(batch, 'Ok Name', 'x'.repeat(31))).toBe(false); expect(await log(batch, 'Ok Name', '+91', 'n'.repeat(301))).toBe(false);
  });
  it('TR-03 accept records the decision and does NOT enrol anyone or hold a seat', async () => {
    await as(coach); const rid = await first();
    expect(await ok(`select public.decide_trial_request('${rid}','accepted','Come Saturday')`)).toBe(true);
    expect((await rows('select status, decision_note from public.trial_requests where id = \'' + rid + '\''))[0]).toEqual({ status: 'accepted', decision_note: 'Come Saturday' });
    expect((await rows('select count(*)::int n from public.enrolments'))[0].n).toBe(0);
    expect((await rows('select count(*)::int n from public.students'))[0].n).toBe(1);
  });
  it('TR-04 waitlist and decline work; an invalid decision is refused', async () => {
    await as(coach); await log(batch, 'Fictional Second'); await log(batch, 'Fictional Third');
    const ids = (await rows(`select id from public.trial_requests where status='requested' order by created_at, id`)).map(r => r.id);
    expect(await ok(`select public.decide_trial_request('${ids[0]}','waitlisted','')`)).toBe(true);
    expect(await ok(`select public.decide_trial_request('${ids[1]}','declined','Batch is full')`)).toBe(true);
    expect(await ok(`select public.decide_trial_request('${ids[1]}','maybe','')`)).toBe(false);
  });
  it('TR-05 a waitlisted request can later be accepted; a decided one cannot change', async () => {
    await as(coach);
    const w = (await rows(`select id from public.trial_requests where status='waitlisted'`))[0].id;
    expect(await ok(`select public.decide_trial_request('${w}','accepted','A seat opened')`)).toBe(true);
    expect(await ok(`select public.decide_trial_request('${w}','declined','')`)).toBe(false);
  });
  it('TR-06 a parent and a stranger see nothing and cannot log or decide', async () => {
    await as(parent);
    expect((await rows('select * from public.trial_requests')).length).toBe(0);
    expect(await log(batch)).toBe(false);
    const rid = await (async () => { await db.exec('reset role'); return first(); })();
    await as(parent); expect(await ok(`select public.decide_trial_request('${rid}','accepted','')`)).toBe(false);
  });
  it('TR-07 a coach of another academy cannot read, log or decide', async () => {
    const rid = await (async () => { await db.exec('reset role'); return first(); })();
    await as(otherCoach);
    expect((await rows('select * from public.trial_requests')).length).toBe(0);
    expect(await log(batch)).toBe(false);
    expect(await ok(`select public.decide_trial_request('${rid}','declined','')`)).toBe(false);
  });
  it('TR-08 direct writes are refused', async () => {
    await as(coach);
    expect(await ok(`insert into public.trial_requests(academy_id,batch_id,child_name,created_by) values ('${academy}','${batch}','Direct','${coach}')`)).toBe(false);
    expect(await ok(`update public.trial_requests set status='accepted'`)).toBe(false);
  });
  it('TR-09 an archived batch takes no new requests', async () => {
    await db.exec(`reset role; update public.batches set archived_at = now() where id = '${batch}'`);
    await as(coach); expect(await log(batch)).toBe(false);
  });
});
