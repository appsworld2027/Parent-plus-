// Voice notes (W1-T3), candidate 202612040010, on a disposable in-memory Postgres (PGlite). Never touches a hosted database.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, parent, academy, foreign, batchA, batchF, sess] = [1, 2, 3, 11, 12, 31, 32, 51].map(id);
let db: PGlite;
const asUser = (user: string | null) => db.exec(`reset role; ${user ? `set request.jwt.claim.sub='${user}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
const asService = () => db.exec("reset role; set request.jwt.claim.sub=''; set role service_role;");
async function rejected(sql: string, params: unknown[] = []) {
  await db.exec('savepoint expected_error');
  try { await expect(db.query(sql, params)).rejects.toBeTruthy(); } finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
const create = async (seconds = 60, batch = batchA, academyId = academy, session: string | null = null) =>
  (await db.query<{ n: string }>('select public.create_voice_note($1,$2,$3,$4) as n', [academyId, batch, session, seconds])).rows[0].n;
const count = async (sql: string) => Number((await db.query<{ c: string }>(sql)).rows[0].c);
async function seedDraft(note: string) {
  await db.exec('reset role');
  const d = (await db.query<{ id: string }>("insert into public.voice_drafts(voice_note_id,academy_id,transcript) values($1,$2,'Fictional text') returning id", [note, academy])).rows[0].id;
  await db.query("insert into public.voice_draft_items(draft_id,academy_id,text) values($1,$2,'Fictional line')", [d, academy]);
  return d;
}
async function putAudio(note: string) {
  await db.exec('reset role');
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('voice-notes',$1,'{\"size\":10,\"mimetype\":\"audio/webm\"}'::jsonb)", [`${academy}/${note}.audio`]);
}

beforeAll(async () => {
  db = await supabaseDatabase();
  const sql = readFileSync(new URL('../supabase/candidates/202612040010_voice_notes.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql); // safe to run twice
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'o@example.test',now(),false),($2,'x@example.test',now(),false),($3,'p@example.test',now(),false)`, [owner, other, parent]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreign, other, 'Fictional B']);
  await db.query('insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,$3,0),($4,$5,$6,0)', [batchA, academy, 'Art', batchF, foreign, 'Chess']);
  await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,now(),now()+interval '1 hour')", [sess, academy, batchA]);
  await asUser(owner);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('voice notes database', () => {
  it('VN-DB-01 the owner creates a note and reads it back with the expected path and 24 h expiry', async () => {
    const n = await create(90, batchA, academy, sess);
    const r = (await db.query<{ storage_path: string; state: string; hours: number }>('select storage_path,state,(extract(epoch from expires_at-created_at)/3600)::int as hours from public.voice_notes where id=$1', [n])).rows[0];
    expect(r).toMatchObject({ storage_path: `${academy}/${n}.audio`, state: 'uploaded', hours: 24 });
  });
  it('VN-DB-02 another coach cannot read the note, its drafts or items, nor discard or create in this academy', async () => {
    const n = await create(); await seedDraft(n);
    await asUser(other);
    for (const t of ['voice_notes', 'voice_drafts', 'voice_draft_items']) expect(await count(`select count(*) c from public.${t}`)).toBe(0);
    await rejected('select public.discard_voice_note($1)', [n]);
    await rejected('select public.create_voice_note($1,$2,null,60)', [academy, batchA]);
  });
  it('VN-DB-03 parent and anon see nothing and cannot call the RPCs', async () => {
    const n = await create(); await seedDraft(n);
    await asUser(parent);
    expect(await count('select count(*) c from public.voice_notes')).toBe(0);
    await rejected('select public.discard_voice_note($1)', [n]);
    await asUser(null);
    await rejected('select count(*) from public.voice_notes');
    await rejected('select public.create_voice_note($1,$2,null,60)', [academy, batchA]);
  });
  it('VN-DB-04 duration 0, 181 and null are rejected; 1 and 180 are accepted', async () => {
    for (const s of [0, 181, -5]) await rejected('select public.create_voice_note($1,$2,null,$3)', [academy, batchA, s]);
    await rejected('select public.create_voice_note($1,$2,null,null)', [academy, batchA]);
    await create(1); await create(180);
  });
  it('VN-DB-05 a batch from another academy, or a session from another batch, is rejected', async () => {
    await rejected('select public.create_voice_note($1,$2,null,60)', [academy, batchF]);
    await db.exec('reset role');
    const s2 = id(52); const b2 = id(33);
    await db.query('insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,$3,0)', [b2, academy, 'Other batch']);
    await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,now(),now()+interval '1 hour')", [s2, academy, b2]);
    await asUser(owner);
    await rejected('select public.create_voice_note($1,$2,$3,60)', [academy, batchA, s2]);
  });
  it('VN-DB-06 no direct insert, update or delete on the tables for authenticated', async () => {
    const n = await create();
    await rejected("insert into public.voice_notes(academy_id,batch_id,created_by,storage_path,duration_seconds) values($1,$2,$3,'x',5)", [academy, batchA, owner]);
    await rejected('update public.voice_notes set duration_seconds=5 where id=$1', [n]);
    await rejected('delete from public.voice_notes where id=$1', [n]);
  });
  it('VN-DB-07 the owner can upload only to the path of an existing note of their academy; others cannot', async () => {
    const n = await create(); const p = `${academy}/${n}.audio`;
    await db.query("insert into storage.objects(bucket_id,name) values('voice-notes',$1)", [p]);
    expect(await count("select count(*) c from storage.objects where bucket_id='voice-notes'")).toBe(1);
    await rejected("insert into storage.objects(bucket_id,name) values('voice-notes',$1)", [`${academy}/${id(99)}.audio`]);
    await asUser(other);
    expect(await count("select count(*) c from storage.objects where bucket_id='voice-notes'")).toBe(0);
    await rejected("insert into storage.objects(bucket_id,name) values('voice-notes',$1)", [p + 'x']);
  });
  it('VN-DB-08 the bucket is private, 10 MB, audio only', async () => {
    await db.exec('reset role');
    expect((await db.query("select public,file_size_limit,allowed_mime_types from storage.buckets where id='voice-notes'")).rows[0]).toEqual({ public: false, file_size_limit: 10485760, allowed_mime_types: ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav'] });
  });
  it('VN-DB-09 discard removes drafts, deletes the storage row, queues blob deletion, keeps the note as discarded', async () => {
    const n = await create(); await putAudio(n); await seedDraft(n); await asUser(owner);
    await db.query('select public.discard_voice_note($1)', [n]);
    expect(await count('select count(*) c from public.voice_drafts')).toBe(0);
    expect(await count('select count(*) c from public.voice_draft_items')).toBe(0);
    expect((await db.query<{ state: string }>('select state from public.voice_notes where id=$1', [n])).rows[0].state).toBe('discarded');
    await db.exec('reset role');
    expect(await count("select count(*) c from storage.objects where bucket_id='voice-notes'")).toBe(0);
    expect((await db.query('select path from coach_private.voice_object_deletions')).rows).toEqual([{ path: `${academy}/${n}.audio` }]);
  });
  it('VN-DB-10 purge is refused to authenticated and anon', async () => {
    await rejected('select public.purge_expired_voice_data()');
    await asUser(null); await rejected('select public.purge_expired_voice_data()');
  });
  it('VN-DB-11 purge removes audio past 24 h and unapproved drafts past 7 days, keeps fresh and approved ones', async () => {
    const old = await create(); const fresh = await create(); const approvedOld = await create();
    await putAudio(old); await putAudio(fresh); await putAudio(approvedOld);
    const dOld = await seedDraft(old); const dFresh = await seedDraft(fresh); const dApproved = await seedDraft(approvedOld);
    await db.query("update public.voice_notes set expires_at=now()-interval '1 minute' where id in ($1,$2)", [old, approvedOld]);
    await db.query("update public.voice_notes set state='approved' where id=$1", [approvedOld]);
    await db.query("update public.voice_drafts set expires_at=now()-interval '1 minute' where id in ($1,$2)", [dOld, dApproved]);
    await db.query("update public.voice_drafts set status='approved' where id=$1", [dApproved]);
    await asService();
    const purged = (await db.query<{ n: number }>('select public.purge_expired_voice_data() as n')).rows[0].n;
    expect(purged).toBeGreaterThan(0);
    await db.exec('reset role');
    expect((await db.query<{ id: string }>('select id from public.voice_drafts')).rows.map(r => r.id).sort()).toEqual([dFresh, dApproved].sort());
    expect((await db.query<{ name: string }>("select name from storage.objects where bucket_id='voice-notes'")).rows.map(r => r.name)).toEqual([`${academy}/${fresh}.audio`]);
    expect(await count(`select count(*) c from public.voice_notes where id='${old}'`)).toBe(0);
    expect(await count(`select count(*) c from public.voice_notes where id='${approvedOld}'`)).toBe(1);
    expect((await db.query<{ path: string }>('select path from coach_private.voice_object_deletions')).rows.map(r => r.path).sort()).toEqual([`${academy}/${old}.audio`, `${academy}/${approvedOld}.audio`].sort());
  });
  it('VN-DB-12 purge with nothing expired removes nothing', async () => {
    const n = await create(); await seedDraft(n); await asService();
    expect((await db.query<{ n: number }>('select public.purge_expired_voice_data() as n')).rows[0].n).toBe(0);
  });
  // ---- Contract alignment (W1 finish): RPCs the voice-draft function and recorder call -------------------------------
  const kid = (n: number) => id(70 + n);
  async function seedKids() {
    await db.exec('reset role');
    await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Aarav Fiction'),($3,$2,'Diya Fiction'),($4,$5,'Zed Foreign')", [kid(1), academy, kid(2), kid(3), foreign]);
    await db.query("insert into public.enrolments(academy_id,student_id,batch_id) values($1,$2,$3),($1,$4,$3)", [academy, kid(1), batchA, kid(2)]);
  }
  it('VN-DB-13 create_voice_note stores the recording type, defaulting to audio/webm, and rejects a non-audio type', async () => {
    const a = await create();
    const b = (await db.query<{ n: string }>("select public.create_voice_note($1,$2,null,30,'audio/mp4') as n", [academy, batchA])).rows[0].n;
    const m = async (n: string) => (await db.query<{ mime: string }>('select mime from public.voice_notes where id=$1', [n])).rows[0].mime;
    expect(await m(a)).toBe('audio/webm'); expect(await m(b)).toBe('audio/mp4');
    await rejected("select public.create_voice_note($1,$2,null,30,'text/html')", [academy, batchA]);
  });
  it('VN-DB-14 reserve_voice_note is service-only, passes under the monthly cap and answers P0002 over it', async () => {
    await rejected('select public.reserve_voice_note($1)', [academy]);
    await asService();
    await db.query('select public.reserve_voice_note($1)', [academy]);
    await db.exec('reset role');
    await db.query("insert into public.voice_notes(academy_id,batch_id,created_by,storage_path,duration_seconds) select $1,$2,$3,'p'||g,5 from generate_series(1,300) g", [academy, batchA, owner]);
    await asService();
    await db.exec('savepoint cap');
    await expect(db.query('select public.reserve_voice_note($1)', [academy])).rejects.toMatchObject({ code: 'P0002' });
    await db.exec('rollback to savepoint cap');
  });
  it('VN-DB-15 voice_note_roster is service-only and returns only children enrolled in the note batch', async () => {
    await seedKids(); await asUser(owner); const n = await create();
    await rejected('select public.voice_note_roster($1)', [n]);
    await asService();
    const r = (await db.query<{ r: { id: string; name: string }[] }>('select public.voice_note_roster($1) as r', [n])).rows[0].r;
    expect(r.map(x => x.id).sort()).toEqual([kid(1), kid(2)].sort());
    expect(JSON.stringify(r)).not.toContain('Zed');
  });
  it('VN-DB-16 save_voice_draft is service-only, stores assigned and unassigned items, marks the note drafted and audio gone', async () => {
    await seedKids(); await asUser(owner); const n = await create();
    const args = [n, 'Fictional transcript', 'en', JSON.stringify([{ studentId: kid(1), text: 'Aarav read well.' }, { studentId: null, text: 'Someone was late.' }]), 'Loose words'];
    await rejected('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5)', args);
    await asService();
    const d = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) as d', args)).rows[0].d;
    await db.exec('reset role');
    const items = (await db.query<{ student_id: string | null; name_unclear: boolean; text: string }>('select student_id,name_unclear,text from public.voice_draft_items where draft_id=$1 order by text', [d])).rows;
    expect(items).toEqual([
      { student_id: kid(1), name_unclear: false, text: 'Aarav read well.' },
      { student_id: null, name_unclear: true, text: 'Loose words' },
      { student_id: null, name_unclear: true, text: 'Someone was late.' },
    ]);
    expect((await db.query<{ state: string; gone: boolean }>('select state, audio_deleted_at is not null as gone from public.voice_notes where id=$1', [n])).rows[0]).toEqual({ state: 'drafted', gone: true });
  });
  it('VN-DB-17 save_voice_draft refuses a child from another academy and a second draft for the same note', async () => {
    await seedKids(); await asUser(owner); const n = await create(); await asService();
    await rejected('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5)', [n, 't', 'en', JSON.stringify([{ studentId: kid(3), text: 'x' }]), '']);
    await db.query('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5)', [n, 't', 'en', JSON.stringify([{ studentId: kid(1), text: 'x' }]), '']);
    const first = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) as d', [n, 't', 'en', JSON.stringify([{ studentId: kid(1), text: 'x' }]), ''])).rows[0].d;
    const again = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) as d', [n, 't', 'en', JSON.stringify([]), ''])).rows[0].d;
    expect(again).toBe(first);   // a retried function call returns the existing draft, never a second one
    await db.exec('reset role');
    expect(await count('select count(*) c from public.voice_drafts')).toBe(1);
  });
  it('VN-DB-19 save_voice_draft queues the audio blob for removal even if the function misses deleting it', async () => {
    await seedKids(); await asUser(owner); const n = await create(); await asService();
    await db.query('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5)', [n, 't', 'en', JSON.stringify([{ studentId: kid(1), text: 'x' }]), '']);
    await db.exec('reset role');
    expect((await db.query<{ path: string }>('select path from coach_private.voice_object_deletions')).rows).toEqual([{ path: `${academy}/${n}.audio` }]);
  });
  it('VN-DB-18 the owner can read their draft and items; another coach cannot', async () => {
    await seedKids(); await asUser(owner); const n = await create(); await asService();
    await db.query('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5)', [n, 't', 'en', JSON.stringify([{ studentId: kid(1), text: 'x' }]), '']);
    await asUser(owner); expect(await count('select count(*) c from public.voice_draft_items')).toBe(1);
    await asUser(other); expect(await count('select count(*) c from public.voice_draft_items')).toBe(0);
  });
});
