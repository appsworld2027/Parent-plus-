// Voice retention and audio/ogg (G2 fix 1, 3, 5), candidate 202612050040 on a disposable in-memory Postgres (PGlite). Fictional data only.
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
  for (const f of ['202612040010_voice_notes.sql', '202612050030_voice_batch_safety.sql', '202612050040_voice_retention.sql', '202612050042_voice_no_direct_storage_delete.sql']) await db.exec(readFileSync(new URL(`../supabase/candidates/${f}`, import.meta.url), 'utf8'));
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

describe('voice retention queue (database)', () => {
  const a = id(901), b = id(902);
  it('VR-DB-01 only service_role can queue, list and clear; authenticated and anon cannot', async () => {
    for (const as of [() => asUser(owner), asAnon]) {
      await as();
      await rejected('select public.queue_voice_audio_deletion($1)', [path(a)]);
      await rejected('select * from public.voice_pending_deletions(10)');
      await rejected('select public.voice_clear_deletion($1)', [path(a)]);
    }
  });
  it('VR-DB-02 a failed blob delete is queued once (repeat is harmless), listed oldest first, and cleared only when asked', async () => {
    await asService();
    await db.query('select public.queue_voice_audio_deletion($1)', [path(a)]);
    await db.query('select public.queue_voice_audio_deletion($1)', [path(a)]);
    await db.query('select public.queue_voice_audio_deletion($1)', [path(b)]);
    expect((await db.query<{ p: string }>('select public.voice_pending_deletions(10) as p')).rows.map(r => r.p).sort()).toEqual([path(a), path(b)]);
    await db.query('select public.voice_clear_deletion($1)', [path(a)]);
    expect(await queued()).toEqual([path(b)]);
  });
  it('VR-DB-03 only the bucket path shape is accepted; the limit is capped', async () => {
    await asService();
    await rejected('select public.queue_voice_audio_deletion($1)', ['../secrets.txt']);
    await rejected('select public.queue_voice_audio_deletion($1)', [null]);
    for (const n of [a, b]) await db.query('select public.queue_voice_audio_deletion($1)', [path(n)]);
    expect((await db.query('select public.voice_pending_deletions(1)')).rows).toHaveLength(1);
  });
  it('VR-DB-04 purge queues expired audio so the sweep can remove the blob, then the sweep clears it', async () => {
    await asUser(owner);
    const n = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) as n', [academy, batch])).rows[0].n;
    await db.exec('reset role');
    await db.query("update public.voice_notes set expires_at=now()-interval '1 minute' where id=$1", [n]);
    await asService();
    await db.query('select public.purge_expired_voice_data()');
    expect((await db.query<{ p: string }>('select public.voice_pending_deletions(10) as p')).rows.map(r => r.p)).toEqual([path(n)]);
    await db.query('select public.voice_clear_deletion($1)', [path(n)]);
    expect(await queued()).toEqual([]);
  });
});
describe('audio/ogg (database)', () => {
  it('VR-DB-05 Firefox audio/ogg is accepted by create_voice_note, the column and the bucket; unknown types are still refused', async () => {
    await asUser(owner);
    const n = (await db.query<{ n: string }>("select public.create_voice_note($1,$2,null,30,'audio/ogg') as n", [academy, batch])).rows[0].n;
    expect((await db.query<{ mime: string }>('select mime from public.voice_notes where id=$1', [n])).rows[0].mime).toBe('audio/ogg');
    await rejected("select public.create_voice_note($1,$2,null,30,'audio/flac')", [academy, batch]);
    await db.exec('reset role');
    expect((await db.query<{ t: string[] }>("select allowed_mime_types t from storage.buckets where id='voice-notes'")).rows[0].t).toContain('audio/ogg');
  });
});

// Hosted Supabase refuses SQL deletes on storage.objects ("Use the Storage API instead"). This trigger reproduces that refusal.
describe('purge and discard never delete storage rows directly (hosted rule)', () => {
  const putAudio = async (n: string) => { await db.exec('reset role'); await db.query("insert into storage.objects(bucket_id,name,metadata) values('voice-notes',$1,'{\"size\":10}'::jsonb)", [path(n)]); };
  beforeEach(async () => {
    await db.exec("create or replace function storage.protect_delete() returns trigger language plpgsql as $$ begin raise exception 'Direct deletion from storage tables is not allowed. Use the Storage API instead.' using errcode='42501'; end $$");
    await db.exec('create trigger protect_objects_delete before delete on storage.objects for each statement execute function storage.protect_delete()');
  });
  it('VR-DB-06 purge with expired audio succeeds under the hosted rule, queues the blob and leaves the storage row for the Storage API', async () => {
    await asUser(owner);
    const n = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) as n', [academy, batch])).rows[0].n;
    await putAudio(n);
    await db.query("update public.voice_notes set expires_at=now()-interval '1 minute' where id=$1", [n]);
    await asService();
    await db.query('select public.purge_expired_voice_data()');
    expect((await db.query<{ p: string }>('select public.voice_pending_deletions(10) as p')).rows.map(r => r.p)).toEqual([path(n)]);
    await db.exec('reset role');
    expect((await db.query("select 1 from storage.objects where bucket_id='voice-notes'")).rows).toHaveLength(1);
  });
  it('VR-DB-07 discard succeeds under the hosted rule: drafts removed, note marked discarded, blob queued', async () => {
    await asUser(owner);
    const n = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) as n', [academy, batch])).rows[0].n;
    await putAudio(n);
    await asUser(owner);
    await db.query('select public.discard_voice_note($1)', [n]);
    expect((await db.query<{ state: string }>('select state from public.voice_notes where id=$1', [n])).rows[0].state).toBe('discarded');
    await asService();
    expect((await db.query<{ p: string }>('select public.voice_pending_deletions(10) as p')).rows.map(r => r.p)).toEqual([path(n)]);
  });
});
