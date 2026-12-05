// S-39 F1 (P65 review): send_batch_announcement must keep the broadcast rate limit that post_batch_announcement keeps
// (coach_private.claim_broadcast: 10 per batch per hour, 30 per day). Disposable PGlite only; fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, otherCoach] = [1, 4].map(id);
const [academy, otherAcademy, batch, otherBatch] = [11, 12, 31, 32].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, unknown>[];
async function err(sql: string) { try { await db.query(sql); return null; } catch (e) { return e as { code?: string; message: string }; } }
const send = (b: string, n: number, key = id(1000 + n)) => `select * from public.send_batch_announcement('${b}', 'Fictional note ${n}', '${key}')`;
const logCount = async (b: string) => Number((await rows(`select count(*)::int as n from public.broadcast_log where batch_id = '${b}' and kind = 'announcement'`))[0].n);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/migrations/202611270023_parent_quick_signals.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611270026_class_announcements.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611280030_web_push.sql', 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202612051320_announcement_delivery', '202612051860_announcement_send_rate_limit']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$2,'Fictional Batch 2')`, [batch, academy, otherBatch]);
});

describe('S-39 F1 send_batch_announcement keeps the broadcast rate limit', () => {
  it('each new send is logged once in broadcast_log; a repeated key is not logged again', async () => {
    await as(coach);
    await db.query(send(batch, 1));
    expect(await logCount(batch)).toBe(1);
    const again = await rows(send(batch, 1));
    expect(again[0].duplicate).toBe(true);
    expect(await logCount(batch)).toBe(1);
  });
  it('the 11th new send to one batch within an hour is refused with 54000 and creates no announcement', async () => {
    await as(coach);
    for (let n = 2; n <= 10; n++) await db.query(send(batch, n));
    expect(await logCount(batch)).toBe(10);
    const before = (await rows(`select count(*)::int as n from public.batch_announcements where batch_id = '${batch}'`))[0].n;
    const e = await err(send(batch, 11));
    expect(e?.code).toBe('54000');
    expect((await rows(`select count(*)::int as n from public.batch_announcements where batch_id = '${batch}'`))[0].n).toBe(before);
  });
  it('a repeated key still returns the earlier announcement when the batch is at its limit (no double message, no refusal)', async () => {
    await as(coach);
    const r = await rows(send(batch, 3));
    expect(r[0].duplicate).toBe(true);
  });
  it('the limit is per batch: another batch of the same coach can still send', async () => {
    await as(coach);
    expect(await err(send(otherBatch, 12))).toBeNull();
  });
  it('the daily limit (30) also applies: old sessions within the day count', async () => {
    await db.exec('reset role');
    await db.query(`insert into public.broadcast_log(academy_id,batch_id,coach_id,kind,created_at) select $1,$2,$3,'announcement', now() - interval '3 hours' from generate_series(1,29)`, [academy, otherBatch, coach]);
    await as(coach);
    expect((await err(send(otherBatch, 13)))?.code).toBe('54000');
  });
  it('another coach cannot send to this batch (refused before any log row is written)', async () => {
    await as(otherCoach);
    expect((await err(send(batch, 14)))?.code).toBe('42501');
    await as(coach);
    expect(await logCount(batch)).toBe(10);
  });
});
