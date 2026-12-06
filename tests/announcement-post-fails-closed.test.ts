// G4 review finding 7 (P97): post_batch_announcement must FAIL CLOSED when coach_private.claim_broadcast is missing.
// Candidate 1850 silently skipped the rate limit then; candidate 202612061900 raises instead and writes nothing. Disposable PGlite only; fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy, batch] = [1, 11, 31].map(id);
let db: PGlite;
async function err(sql: string) { try { await db.query(sql); return null; } catch (e) { return e as { code?: string; message: string }; } }
const post = (n: number) => `select public.post_batch_announcement('${batch}', 'Fictional update ${n}')`;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
const count = async () => { await db.exec('reset role'); const n = Number((await db.query<{ n: number }>(`select count(*)::int n from public.batch_announcements where batch_id = '${batch}'`)).rows[0].n); await as(coach); return n; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/migrations/202611270023_parent_quick_signals.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611270026_class_announcements.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611280030_web_push.sql', 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202612051320_announcement_delivery', '202612051850_announcement_preview_once', '202612061900_announcement_post_fails_closed'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  await as(coach);
});

describe('candidate 1900: post_batch_announcement fails closed without claim_broadcast', () => {
  it('with claim_broadcast present: a post goes out and is logged once in broadcast_log', async () => {
    expect(await err(post(1))).toBeNull(); expect(await count()).toBe(1);
    await db.exec('reset role'); expect(Number((await db.query<{ n: number }>(`select count(*)::int n from public.broadcast_log where batch_id = '${batch}' and kind = 'announcement'`)).rows[0].n)).toBe(1); await as(coach);
  });
  it('the rate limit (11th in an hour, 54000) and send-once (23505) still hold', async () => {
    for (let n = 2; n <= 10; n++) expect(await err(post(n))).toBeNull();
    expect((await err(post(11)))?.code).toBe('54000');
    await db.exec(`reset role; delete from public.broadcast_log;`); await as(coach);
    expect((await err(post(1)))?.code).toBe('23505'); expect(await count()).toBe(10);
  });
  it('with claim_broadcast missing: the post is refused with an error and writes no announcement', async () => {
    await db.exec(`reset role; delete from public.broadcast_log; alter function coach_private.claim_broadcast(uuid, text) rename to claim_broadcast_off;`); await as(coach);
    const e = await err(post(12));
    expect(e).not.toBeNull(); expect(e?.code).toBe('55000'); expect(e?.message).toBe('Announcements are paused: the sending limit is not available');
    expect(await count()).toBe(10);
    await db.exec(`reset role; alter function coach_private.claim_broadcast_off(uuid, text) rename to claim_broadcast;`); await as(coach);
    expect(await err(post(12))).toBeNull(); expect(await count()).toBe(11);
  });
  it('grants stay: anon cannot call it; authenticated can', async () => {
    await db.exec('reset role');
    const g = (await db.query<{ anon: boolean; auth: boolean }>(`select has_function_privilege('anon','public.post_batch_announcement(uuid,text)','execute') anon, has_function_privilege('authenticated','public.post_batch_announcement(uuid,text)','execute') auth`)).rows[0];
    expect(g).toEqual({ anon: false, auth: true }); await as(coach);
  });
});
