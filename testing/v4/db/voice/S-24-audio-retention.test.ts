// S-24 Transcription failed: the audio is kept for up to 24 hours, nothing is sent; after approve, discard or 24 hours the audio is deleted. Database leg.
// Oracle: 05-scenarios.md S-24; prototype: "Audio is deleted when you approve or discard, and within 24 hours." Disposable PGlite; fictional data.
// "Time passes" is simulated by moving the note's created_at and expires_at back together, so the 24 hour default itself is under test (D1).
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACADEMY, KIDS, OTHER, OWNER, asService, asUser, count, newNote, openVoiceDb, rejected, saveDraft, seed } from './voiceDb';

let db: PGlite;
beforeAll(async () => { db = await openVoiceDb(); }, 120_000);
beforeEach(async () => { await db.exec('begin'); await seed(db); });
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

const pathOf = (note: string) => `${ACADEMY}/${note}.audio`;
async function putAudio(note: string) {
  await db.exec('reset role');
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('voice-notes',$1,'{\"size\":10,\"mimetype\":\"audio/webm\"}'::jsonb)", [pathOf(note)]);
}
const audioPresent = async (note: string) => { await db.exec('reset role'); return (await count(db, "select count(*) c from storage.objects where bucket_id='voice-notes' and name=$1", [pathOf(note)])) === 1; };
const queued = async (note: string) => { await db.exec('reset role'); return (await count(db, 'select count(*) c from coach_private.voice_object_deletions where path=$1', [pathOf(note)])) === 1; };
const row = async (note: string) => { await db.exec('reset role'); return (await db.query<{ state: string; audio_deleted_at: string | null }>('select state,audio_deleted_at from public.voice_notes where id=$1', [note])).rows[0]; };
const ageBy = async (interval: string) => { await db.exec('reset role'); await db.query(`update public.voice_notes set created_at=created_at - interval '${interval}', expires_at=expires_at - interval '${interval}'`); await db.query(`update public.voice_drafts set created_at=created_at - interval '${interval}', expires_at=expires_at - interval '${interval}'`); };
const purge = async () => { await asService(db); const n = (await db.query<{ n: number }>('select public.purge_expired_voice_data() as n')).rows[0].n; await db.exec('reset role'); return n; };

describe('S-24 audio retention (database)', () => {
  it('S-24 D1 a new recording is kept for exactly 24 hours (expires_at is created_at + 24 h)', async () => {
    const note = await newNote(db); await db.exec('reset role');
    const h = (await db.query<{ s: number }>('select extract(epoch from expires_at - created_at)::int as s from public.voice_notes where id=$1', [note])).rows[0].s;
    expect(h).toBe(24 * 3600);
  });

  it('S-24 D2 a failed transcription leaves the audio readable by the coach, with no draft, no observation and no handoff (nothing is sent)', async () => {
    const note = await newNote(db); await putAudio(note); await asUser(db, OWNER);
    expect((await db.query<{ state: string }>('select state from public.voice_notes where id=$1', [note])).rows[0].state).toBe('uploaded');
    await db.exec('reset role');
    for (const t of ['voice_drafts', 'observations', 'parent_feedback_handoffs']) expect(await count(db, `select count(*) c from public.${t}`), t).toBe(0);
    expect(await audioPresent(note)).toBe(true);
  });

  it('S-24 D3 N2 at 23 h 59 min the audio is still there after the purge job; at 24 h 01 min it is deleted and queued for blob removal', async () => {
    const note = await newNote(db); await putAudio(note);
    await ageBy('23 hours 59 minutes'); await purge();
    expect(await audioPresent(note)).toBe(true); expect((await row(note)).audio_deleted_at).toBeNull();
    await ageBy('2 minutes'); await purge();
    expect(await audioPresent(note)).toBe(false); expect(await queued(note)).toBe(true);
  });

  it('S-24 D4 N3 discard deletes the audio now, removes the draft, and the note is discarded (not waiting for 24 h)', async () => {
    const note = await newNote(db); await putAudio(note);
    const draft = await saveDraft(db, note, [{ studentId: KIDS.Ria, text: 'Ria rolled her coil all by herself.' }]);
    await asUser(db, OWNER); await db.query('select public.discard_voice_note($1)', [note]);
    expect(await audioPresent(note)).toBe(false); expect(await queued(note)).toBe(true);
    expect((await row(note)).state).toBe('discarded'); expect((await row(note)).audio_deleted_at).not.toBeNull();
    await db.exec('reset role'); expect(await count(db, 'select count(*) c from public.voice_drafts where id=$1', [draft])).toBe(0);
  });

  it('S-24 D5 once a draft is made the audio is marked deleted and queued for removal at once; approving afterwards keeps it deleted', async () => {
    const note = await newNote(db); await putAudio(note);
    const draft = await saveDraft(db, note, [{ studentId: KIDS.Ria, text: 'Ria rolled her coil all by herself.' }]);
    expect((await row(note)).audio_deleted_at).not.toBeNull(); expect(await queued(note)).toBe(true);
    await asUser(db, OWNER);
    const item = (await db.query<{ id: string }>('select id from public.voice_draft_items where draft_id=$1', [draft])).rows[0].id;
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [draft, [item], []]);
    expect((await row(note)).state).toBe('approved'); expect((await row(note)).audio_deleted_at).not.toBeNull();
  });

  it('S-24 D6 an unapproved draft is removed after 7 days (still there at 6 d 23 h), an approved one is kept', async () => {
    const a = await newNote(db), b = await newNote(db);
    const open = await saveDraft(db, a, [{ studentId: KIDS.Ria, text: 'Ria rolled her coil all by herself.' }]);
    const done = await saveDraft(db, b, [{ studentId: KIDS.Aarav, text: 'Aarav needed a little help but kept trying.' }]);
    await asUser(db, OWNER); const item = (await db.query<{ id: string }>('select id from public.voice_draft_items where draft_id=$1', [done])).rows[0].id;
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [done, [item], []]);
    await ageBy('6 days 23 hours'); await purge(); await db.exec('reset role');
    expect(await count(db, 'select count(*) c from public.voice_drafts where id=$1', [open])).toBe(1);
    await ageBy('2 hours'); await purge(); await db.exec('reset role');
    expect(await count(db, 'select count(*) c from public.voice_drafts where id=$1', [open])).toBe(0);
    expect(await count(db, 'select count(*) c from public.voice_drafts where id=$1', [done])).toBe(1);
  });

  it('S-24 D7 X5 the purge job is not callable by a coach or anon, and another coach cannot discard this note', async () => {
    const note = await newNote(db); await putAudio(note);
    for (const who of [OWNER, OTHER, null]) { await asUser(db, who); await rejected(db, 'select public.purge_expired_voice_data()'); }
    await asUser(db, OTHER); await rejected(db, 'select public.discard_voice_note($1)', [note]);
    expect(await audioPresent(note)).toBe(true);
  });

  it('S-24 D8 X3 the purge is repeatable: running it twice removes nothing more and fails nothing', async () => {
    const note = await newNote(db); await putAudio(note); await ageBy('25 hours');
    await purge(); const second = await purge();
    expect(second).toBe(0); expect(await audioPresent(note)).toBe(false);
  });
});
