// S-23 Cross-child mention, database leg: "no text naming another child ever reaches a family", even when the app screen is bypassed (direct API approve).
// Oracle: 05-scenarios.md S-23 and 09-ai-privacy-safeguarding.md (no cross-child leak); prototype P-4 "Ria made a bowl, unlike Aarav who found it hard."
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BATCH, ACADEMY, KIDS, OWNER, asUser, count, id, openVoiceDb, seed } from './voiceDb';

let db: PGlite;
beforeAll(async () => { db = await openVoiceDb(); }, 120_000);
beforeEach(async () => { await db.exec('begin'); await seed(db); await asUser(db, OWNER); });
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

const save = async (obs: string, kind: 'student' | 'batch', recipients: string[], note: string) => {
  await db.exec('savepoint s23'); // a refusal must not abort the surrounding test transaction
  try { return await db.query("select (public.save_observation($1,$2,0,$3,null,$4,$5::uuid[],$6,'recorded')).revision as revision", [ACADEMY, obs, BATCH, kind, recipients, note]); }
  catch (e) { await db.exec('rollback to savepoint s23'); throw e; } finally { await db.exec('release savepoint s23').catch(() => undefined); }
};
const handoffsFor = async (kid: string) => (await db.query<{ snapshot: { note: string } }>("select snapshot from public.parent_feedback_handoffs where student_id=$1 and state<>'cancelled'", [kid])).rows.map(r => r.snapshot.note);

describe('S-23 cross-child mention (database)', () => {
  it('S-23 D1 a note that names only its own child is saved and queued for that child (control: no false positive)', async () => {
    const o = id(901); const r = await save(o, 'student', [KIDS.Ria], 'Ria made a bowl and Ria was proud.');
    await db.query('select public.queue_parent_feedback($1,$2,$3,$4,$5::uuid[],$6::uuid[])', [ACADEMY, o, (r.rows[0] as { revision: number }).revision, o, [KIDS.Ria], []]);
    expect(await handoffsFor(KIDS.Ria)).toEqual(['Ria made a bowl and Ria was proud.']);
  });

  it('S-23 D2 N4 a direct call that saves "Ria made a bowl, unlike Aarav ..." for Ria alone is refused, so it can never be queued for her family', async () => {
    const o = id(902); let refused = false;
    try { await save(o, 'student', [KIDS.Ria], 'Ria made a bowl, unlike Aarav who found it hard.'); } catch { refused = true; }
    expect(refused, 'the database must refuse a single-child note that names another enrolled child').toBe(true);
    expect(await count(db, 'select count(*) c from public.observations where id=$1', [o])).toBe(0);
  });

  it('S-23 D3 N1 the possessive "Aarav’s" in a note for Ria is refused the same way', async () => {
    let refused = false;
    try { await save(id(903), 'student', [KIDS.Ria], 'Ria’s bowl was bigger than Aarav’s.'); } catch { refused = true; }
    expect(refused, 'a possessive naming another child must be refused').toBe(true);
  });

  it('S-23 D4 a group (batch) note that names a child is refused, so no family receives another child’s name in a group note', async () => {
    const o = id(904); let refused = false;
    try { const r = await save(o, 'batch', Object.values(KIDS), 'Everyone worked hard, thanks to Kiara.'); await db.query('select public.queue_parent_feedback($1,$2,$3,$4,$5::uuid[],$6::uuid[])', [ACADEMY, o, (r.rows[0] as { revision: number }).revision, o, Object.values(KIDS), []]); } catch { refused = true; }
    expect(refused, 'a group note naming Kiara must not be queued for the four families').toBe(true);
    expect(await handoffsFor(KIDS.Vihaan)).toEqual([]);
  });
});
