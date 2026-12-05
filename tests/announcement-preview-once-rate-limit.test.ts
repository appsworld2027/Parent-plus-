// G4 review F2 (drift): candidate 202612051850 replaces post_batch_announcement; it must keep the broadcast rate limit
// (coach_private.claim_broadcast, 10 per batch per hour) that the hosted function already has. Disposable PGlite only; fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy, batch] = [1, 11, 31].map(id);
let db: PGlite;
async function err(sql: string) { try { await db.query(sql); return null; } catch (e) { return e as { code?: string; message: string }; } }
const post = (n: number) => `select public.post_batch_announcement('${batch}', 'Fictional update ${n}')`;

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/migrations/202611270023_parent_quick_signals.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611270026_class_announcements.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611280030_web_push.sql', 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202612051320_announcement_delivery', '202612051850_announcement_preview_once'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  await db.exec(`set request.jwt.claim.sub = '${coach}'; set role authenticated;`);
});

describe('F2 candidate 1850 post_batch_announcement keeps the broadcast rate limit', () => {
  it('ten different messages in an hour go out; the eleventh is refused with 54000 and creates no announcement', async () => {
    for (let n = 1; n <= 10; n++) expect(await err(post(n))).toBeNull();
    const e = await err(post(11));
    expect(e?.code).toBe('54000');
    await db.exec('reset role');
    expect(Number((await db.query<{ n: number }>(`select count(*)::int n from public.batch_announcements where batch_id = '${batch}'`)).rows[0].n)).toBe(10);
    await db.exec(`set request.jwt.claim.sub = '${coach}'; set role authenticated;`);
  });
  it('the send-once rule still holds: the same text twice in 24 hours is refused with 23505', async () => {
    await db.exec(`reset role; delete from public.broadcast_log; set request.jwt.claim.sub = '${coach}'; set role authenticated;`);
    expect((await err(post(1)))?.code).toBe('23505');
  });
});
