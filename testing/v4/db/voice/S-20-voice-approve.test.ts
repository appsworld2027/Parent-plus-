// S-20 Voice happy path, database leg: P-1 (Ria, Aarav, Kiara, Vihaan) is drafted, approved per child, and each family update is visible only to its own family.
// Oracle: 05-scenarios.md S-20 ("approve publishes four in-app updates, each visible only to its family") and X5 access. Disposable PGlite; fictional data.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { splitByChild } from '../../../../supabase/functions/voice-draft/splitByChild';
import { rosterOf, sample } from '../../unit/voice/voiceFixtures';
import { KIDS, OTHER, OWNER, PARENT, approveItem, asUser, byRosterId, count, draftItems, newNote, openVoiceDb, rejected, saveDraft, seed } from './voiceDb';

let db: PGlite;
beforeAll(async () => { db = await openVoiceDb(); }, 120_000);
beforeEach(async () => { await db.exec('begin'); await seed(db); });
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

/** Draft exactly as voice-draft stores P-1: splitter items, the group remark as a batch item. */
async function draftP1() {
  const r = splitByChild(sample('P-1').transcript, rosterOf('P-1'));
  const note = await newNote(db);
  const items = [...r.items.map(i => ({ studentId: byRosterId[i.studentId!], text: i.text })), ...(r.batch ? [{ studentId: null, text: r.batch, scope: 'batch' }] : [])];
  const draft = await saveDraft(db, note, items, r.unassigned);
  return { note, draft, rows: await draftItems(db, draft) };
}
async function approveAll(rows: Awaited<ReturnType<typeof draftItems>>) {
  const everyone = Object.values(KIDS);
  for (const i of rows) await approveItem(db, i, i.scope === 'batch' ? everyone : [i.student_id!]);
  await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [rows.length ? (await db.query<{ draft_id: string }>('select draft_id from public.voice_draft_items where id=$1', [rows[0].id])).rows[0].draft_id : null, rows.map(r => r.id), []]);
}

describe('S-20 voice happy path (database)', () => {
  it('S-20 D1 the draft holds one note per child and one group note, each child note for exactly its own child; the audio is already queued for deletion', async () => {
    const { note, rows } = await draftP1();
    expect(rows).toHaveLength(5);
    expect(rows.filter(r => r.scope === 'batch')).toHaveLength(1); expect(rows.find(r => r.scope === 'batch')).toMatchObject({ student_id: null, text: 'Everyone worked hard on pinch pots today.' });
    for (const [name, kid] of Object.entries(KIDS)) expect(rows.filter(r => r.student_id === kid).map(r => r.text), name).toHaveLength(1);
    expect(rows.find(r => r.student_id === KIDS.Ria)!.text).toBe('Ria rolled her coil all by herself.');
    const n = (await db.query<{ state: string; audio_deleted_at: string | null; storage_path: string }>('select state,audio_deleted_at,storage_path from public.voice_notes where id=$1', [note])).rows[0];
    expect(n.state).toBe('drafted'); expect(n.audio_deleted_at).not.toBeNull();
    await db.exec('reset role');
    expect(await count(db, 'select count(*) c from coach_private.voice_object_deletions where path=$1', [n.storage_path])).toBe(1);
  });

  it('S-20 D2 approving makes four single-child updates plus one group update: every family gets only its own note and the group note, never another child’s note', async () => {
    const { rows } = await draftP1(); await approveAll(rows);
    const hand = (await db.query<{ student_id: string; snapshot: { note: string }; state: string }>("select student_id,snapshot,state from public.parent_feedback_handoffs where state<>'cancelled'")).rows;
    expect(hand).toHaveLength(8);   // 4 own notes + 4 copies of the group note
    for (const [name, kid] of Object.entries(KIDS)) {
      const mine = hand.filter(h => h.student_id === kid).map(h => h.snapshot.note).sort();
      expect(mine, name).toHaveLength(2);
      expect(mine.filter(t => t === 'Everyone worked hard on pinch pots today.'), name).toHaveLength(1);
      const own = mine.find(t => t !== 'Everyone worked hard on pinch pots today.')!;
      expect(own, name).toContain(name);
      for (const other of Object.keys(KIDS).filter(k => k !== name)) expect(own, `${name}'s update must not name ${other}`).not.toMatch(new RegExp(`\\b${other}\\b`));
    }
    const rec = (await db.query<{ observation_id: string; c: string }>('select observation_id,count(*) c from public.observation_recipients group by observation_id')).rows;
    expect(rec.map(r => Number(r.c)).sort()).toEqual([1, 1, 1, 1, 4]);
    expect(hand.every(h => h.state === 'awaiting_parent_link')).toBe(true);   // nothing is delivered to a family that has not connected
  });

  it('S-20 D3 N5 after approve the draft and its items are closed and the voice note is approved with the audio marked deleted', async () => {
    const { note, draft, rows } = await draftP1(); await approveAll(rows);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [draft])).rows[0].status).toBe('approved');
    expect((await db.query<{ status: string }>('select distinct status from public.voice_draft_items where draft_id=$1', [draft])).rows).toEqual([{ status: 'approved' }]);
    const n = (await db.query<{ state: string; audio_deleted_at: string | null }>('select state,audio_deleted_at from public.voice_notes where id=$1', [note])).rows[0];
    expect(n.state).toBe('approved'); expect(n.audio_deleted_at).not.toBeNull();
  });

  it('S-20 D4 N2 approving twice (a retry or double tap) creates no second observation and no second handoff', async () => {
    const { rows } = await draftP1(); await approveAll(rows);
    for (const i of rows) await approveItem(db, i, i.scope === 'batch' ? Object.values(KIDS) : [i.student_id!]);
    expect(await count(db, 'select count(*) c from public.observations')).toBe(5);
    expect(await count(db, "select count(*) c from public.parent_feedback_handoffs where state<>'cancelled'")).toBe(8);
  });

  it('S-20 D5 N3 another academy’s coach, a signed-in parent and anon see no draft, no observation and no handoff of this academy', async () => {
    const { rows } = await draftP1(); await approveAll(rows);
    for (const who of [OTHER, PARENT, null]) {
      await asUser(db, who);
      for (const t of ['voice_notes', 'voice_drafts', 'voice_draft_items', 'observations', 'observation_recipients', 'parent_feedback_handoffs']) {
        let seen = 0; try { seen = await count(db, `select count(*) c from public.${t}`); } catch { seen = 0; }
        expect(seen, `${who ?? 'anon'} reading ${t}`).toBe(0);
      }
    }
  });

  it('S-20 D6 X3 a draft cannot be closed by another academy’s coach, and cannot be closed with an item left undecided', async () => {
    const { draft, rows } = await draftP1();
    await asUser(db, OTHER); await rejected(db, 'select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [draft, rows.map(r => r.id), []]);
    await asUser(db, OWNER); await rejected(db, 'select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [draft, rows.slice(1).map(r => r.id), []], /Decide every item/);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [draft])).rows[0].status).toBe('draft');
  });

  it('S-20 D7 the draft function’s database write (save_voice_draft) is not callable by a signed-in coach, so a draft cannot be planted from the app', async () => {
    const note = await newNote(db); await asUser(db, OWNER);
    await rejected(db, "select public.save_voice_draft($1,'t','en','[]'::jsonb,'')", [note]);
    await db.exec('reset role'); expect(await count(db, 'select count(*) c from public.voice_drafts')).toBe(0);
  });
});
