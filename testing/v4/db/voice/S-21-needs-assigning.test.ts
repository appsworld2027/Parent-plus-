// S-21 Shared first name goes to Needs assigning; approve is blocked until the coach assigns or discards it. Database leg (the rule must hold even if the screen is bypassed).
// Oracle: 05-scenarios.md S-21; prototype P-2 (two children called Ria). Disposable PGlite; fictional data.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACADEMY, BATCH, FOREIGN, FOREIGN_BATCH, KIDS, OTHER, OWNER, asUser, count, draftItems, id, newNote, openVoiceDb, rejected, saveDraft, seed } from './voiceDb';

let db: PGlite; const RIA_SEN = id(81), RIA_DAS = id(82), STRANGER = id(83);
beforeAll(async () => { db = await openVoiceDb(); }, 120_000);
beforeEach(async () => {
  await db.exec('begin'); await seed(db);
  await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Ria Sen'),($3,$2,'Ria Das')", [RIA_SEN, ACADEMY, RIA_DAS]);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')", [ACADEMY, RIA_SEN, BATCH, RIA_DAS]);
  await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Fictional Stranger')", [STRANGER, FOREIGN]);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01')", [FOREIGN, STRANGER, FOREIGN_BATCH]);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

/** P-2 as stored: Aarav's note, the group remark, and "Ria made a lovely flower." left for the coach (no child). */
async function draftP2() {
  const note = await newNote(db);
  const draft = await saveDraft(db, note, [{ studentId: KIDS.Aarav, text: 'Aarav was very focused today.' }, { studentId: null, text: 'Everyone enjoyed colour mixing today.', scope: 'batch' }], 'Ria made a lovely flower.');
  const rows = await draftItems(db, draft); const loose = rows.find(r => r.text === 'Ria made a lovely flower.')!;
  return { draft, rows, loose };
}
const finish = (draft: string, ok: string[], skip: string[]) => db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [draft, ok, skip]);
const status = async (draft: string) => (await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [draft])).rows[0].status;

describe('S-21 needs assigning (database)', () => {
  it('S-21 D1 the shared-name sentence is stored with no child and flagged as unclear: it is not guessed onto either Ria', async () => {
    const { loose } = await draftP2();
    expect(loose.student_id).toBeNull();
    expect((await db.query<{ name_unclear: boolean }>('select name_unclear from public.voice_draft_items where id=$1', [loose.id])).rows[0].name_unclear).toBe(true);
    expect(await count(db, 'select count(*) c from public.voice_draft_items where student_id in ($1,$2)', [RIA_SEN, RIA_DAS])).toBe(0);
  });

  it('S-21 D2 approving the unassigned item is refused ("Choose a child before approving") and the draft stays open', async () => {
    const { draft, rows, loose } = await draftP2();
    await rejected(db, 'select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [draft, rows.map(r => r.id), []], /Choose a child before approving/);
    expect(await status(draft)).toBe('draft');
    expect(loose.status).toBe('pending');
  });

  for (const [who, kid] of [['Ria Sen', RIA_SEN], ['Ria Das', RIA_DAS]] as const) {
    it(`S-21 D3 N1 assigning the sentence to ${who} lets the draft close; the item then belongs to ${who} only`, async () => {
      const { draft, rows, loose } = await draftP2();
      await db.query('select public.assign_voice_draft_item($1,$2)', [loose.id, kid]);
      expect((await draftItems(db, draft)).find(r => r.id === loose.id)!.student_id).toBe(kid);
      await finish(draft, rows.map(r => r.id), []);
      expect(await status(draft)).toBe('approved');
    });
  }

  it('S-21 D4 N2 discarding (skipping) the sentence lets the draft close with that item skipped, and nothing was ever assigned to a child', async () => {
    const { draft, rows, loose } = await draftP2();
    await finish(draft, rows.filter(r => r.id !== loose.id).map(r => r.id), [loose.id]);
    expect(await status(draft)).toBe('approved');
    expect((await draftItems(db, draft)).find(r => r.id === loose.id)).toMatchObject({ status: 'skipped', student_id: null });
  });

  it('S-21 D5 X5 the sentence cannot be assigned to a child of another academy or by another academy’s coach', async () => {
    const { loose } = await draftP2();
    await rejected(db, 'select public.assign_voice_draft_item($1,$2)', [loose.id, STRANGER], /Child is not in this batch/);
    await asUser(db, OTHER); await rejected(db, 'select public.assign_voice_draft_item($1,$2)', [loose.id, RIA_SEN]);
    await asUser(db, OWNER);
    expect((await draftItems(db, (await db.query<{ draft_id: string }>('select draft_id from public.voice_draft_items where id=$1', [loose.id])).rows[0].draft_id)).find(r => r.id === loose.id)!.student_id).toBeNull();
  });

  it('S-21 D6 X3 once the draft is closed the sentence cannot be assigned again (no late change after approve)', async () => {
    const { draft, rows, loose } = await draftP2();
    await finish(draft, rows.filter(r => r.id !== loose.id).map(r => r.id), [loose.id]);
    await rejected(db, 'select public.assign_voice_draft_item($1,$2)', [loose.id, RIA_SEN]);
  });
});
