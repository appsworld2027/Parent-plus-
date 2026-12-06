// QA-DEF-1905 (P101): a recording left during upload or drafting (state uploaded/transcribing/failed, no draft) has its audio
// queued for deletion after one hour instead of waiting for the 24-hour expiry. Candidate 202612061500 on disposable PGlite. Fictional data only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, batch] = [1, 2, 11, 31].map(id);
let db: PGlite;
const asUser = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const asService = () => db.exec("reset role; set request.jwt.claim.sub=''; set role service_role;");
const asAnon = () => db.exec("reset role; set request.jwt.claim.sub=''; set role anon;");
async function rejected(sql: string, params: unknown[] = []) {
  await db.exec('savepoint expected_error');
  try { await expect(db.query(sql, params)).rejects.toBeTruthy(); } finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
const path = (n: string) => `${academy}/${n}.audio`;
const queued = async () => (await db.exec('reset role'), await db.query<{ path: string }>('select path from coach_private.voice_object_deletions order by path')).rows.map(r => r.path);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202612040010_voice_notes.sql', '202612050030_voice_batch_safety.sql', '202612050040_voice_retention.sql', '202612050042_voice_no_direct_storage_delete.sql', '202612061500_voice_orphan_sweep.sql']) await db.exec(readFileSync(new URL(`../supabase/candidates/${f}`, import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../supabase/candidates/202612050040_voice_retention.sql', import.meta.url), 'utf8')); // safe to run twice
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'o@example.test',now(),false),($2,'x@example.test',now(),false)`, [owner, other]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [academy, owner, 'Fictional A']);
  await db.query("insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,'Art',0)", [batch, academy]);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });


const note = async (age: string, state = 'uploaded') => {
  await asUser(owner);
  const n = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) as n', [academy, batch])).rows[0].n;
  await db.exec('reset role');
  await db.query(`update public.voice_notes set created_at=now()-interval '${age}', state=$2 where id=$1`, [n, state]);
  return n;
};
const purge = async () => { await asService(); await db.query('select public.purge_expired_voice_data()'); await db.exec('reset role'); };
describe('orphaned recordings (QA-DEF-1905)', () => {
  it('VO-01 an uploaded recording with no draft after an hour: audio queued and the note removed', async () => {
    const n = await note('61 minutes');
    await purge();
    expect(await queued()).toEqual([path(n)]);
    expect((await db.query('select 1 from public.voice_notes where id=$1', [n])).rows).toHaveLength(0);
  });
  it('VO-02 transcribing and failed recordings left for an hour are swept the same way', async () => {
    const t = await note('2 hours', 'transcribing'), f = await note('90 minutes', 'failed');
    await purge();
    expect(await queued()).toEqual([path(t), path(f)].sort());
  });
  it('VO-03 a recording younger than an hour is kept (the tutor may still be drafting or retrying)', async () => {
    const n = await note('20 minutes');
    await purge();
    expect(await queued()).toEqual([]);
    expect((await db.query('select audio_deleted_at from public.voice_notes where id=$1', [n])).rows[0]).toMatchObject({ audio_deleted_at: null });
  });
  it('VO-04 a recording that has a draft is never swept early, whatever its state', async () => {
    const n = await note('3 hours');
    await db.query("insert into public.voice_drafts(academy_id,voice_note_id,transcript) values($1,$2,'Fictional transcript')", [academy, n]);
    await purge();
    expect(await queued()).toEqual([]);
  });
  it('VO-05 drafted and approved notes are untouched by the early sweep', async () => {
    await note('5 hours', 'drafted'); await note('5 hours', 'approved');
    await purge();
    expect(await queued()).toEqual([]);
  });
  it('VO-06 the function stays service-only and SECURITY DEFINER with an empty search_path', async () => {
    const r = (await db.query<{ d: boolean; c: string[] }>("select prosecdef d, proconfig c from pg_proc where proname='purge_expired_voice_data'")).rows[0];
    expect(r.d).toBe(true); expect(r.c.join()).toMatch(/search_path=("")?$/);
    await asUser(owner); await rejected('select public.purge_expired_voice_data()');
  });
});
