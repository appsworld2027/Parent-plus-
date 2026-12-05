// S-25 180 second cap, database leg: the server enforces the same limit as the recorder, so a client that skips the app cap cannot store a longer note.
// Oracle: 05-scenarios.md S-25 ("179 vs 180 vs 181 s"). Disposable PGlite; fictional data.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACADEMY, BATCH, OWNER, asUser, count, openVoiceDb, rejected, seed } from './voiceDb';

let db: PGlite;
beforeAll(async () => { db = await openVoiceDb(); }, 120_000);
beforeEach(async () => { await db.exec('begin'); await seed(db); await asUser(db, OWNER); });
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });
const make = (s: number | null) => db.query<{ n: string }>('select public.create_voice_note($1,$2,null,$3) as n', [ACADEMY, BATCH, s]);
const stored = async (n: string) => (await db.query<{ duration_seconds: number }>('select duration_seconds from public.voice_notes where id=$1', [n])).rows[0].duration_seconds;

describe('S-25 recording length (database)', () => {
  it('S-25 D1 N1 179 s and 180 s are stored as sent', async () => {
    expect(await stored((await make(179)).rows[0].n)).toBe(179);
    expect(await stored((await make(180)).rows[0].n)).toBe(180);
  });
  it('S-25 D2 N1 181 s is refused ("between 1 and 180 seconds") and nothing is stored', async () => {
    await rejected(db, 'select public.create_voice_note($1,$2,null,181)', [ACADEMY, BATCH], /between 1 and 180 seconds/);
    expect(await count(db, 'select count(*) c from public.voice_notes')).toBe(0);
  });
  it('S-25 D3 X1 0 s, a negative length and a missing length are refused', async () => {
    for (const s of [0, -5, null]) { await rejected(db, 'select public.create_voice_note($1,$2,null,$3)', [ACADEMY, BATCH, s], /between 1 and 180 seconds/); }
  });
});
