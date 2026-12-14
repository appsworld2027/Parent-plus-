// W2.6 (requirement 3.13 Dismiss and personalise cards): "Not now" hides a discovery card for 7 days, "Show fewer like this"
// for 30, and the choice survives a reload because src/experience/service.ts stores it in coach_persona.prefs.dismissed.
// Validates supabase/candidates/202612131800_coach_persona.sql on a DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import type { Behaviour } from '../../src/experience';
import { dismissalsFromPrefs, loadDismissals, saveDismissal } from '../../src/experience/service';
import { actAs, pgliteClient, uid } from './persona-pglite';

const [owner, other] = [1, 2].map(uid);
let db: PGlite;
let client: ReturnType<typeof pgliteClient>;
const NOW = new Date('2026-12-14T09:00:00.000Z');
const empty: Behaviour = { opened: [], dismissed: [], ideas: [] };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
  client = pgliteClient(db);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('card dismissals (3.13)', () => {
  it('"Not now" hides for 7 days and is read back after a reload', async () => {
    await actAs(db, owner);
    const r = await saveDismissal(client, empty, 'tryThis', 'not_now', NOW);
    expect(r.ok).toBe(true);
    expect(r.behaviour.dismissed).toEqual([{ card: 'tryThis', until: '2026-12-21T09:00:00.000Z' }]);
    expect(await loadDismissals(client, owner, NOW)).toEqual({ ok: true, dismissed: [{ card: 'tryThis', until: '2026-12-21T09:00:00.000Z' }] });
  });
  it('"Show fewer like this" hides for 30 days and replaces an earlier choice for the same card', async () => {
    await actAs(db, owner);
    const a = await saveDismissal(client, empty, 'page', 'not_now', NOW);
    const b = await saveDismissal(client, a.behaviour, 'page', 'fewer', NOW);
    expect(b.behaviour.dismissed).toEqual([{ card: 'page', until: '2027-01-13T09:00:00.000Z' }]);
    expect((await loadDismissals(client, owner, NOW)).dismissed).toEqual(b.behaviour.dismissed);
  });
  it('expired dismissals are dropped on save and on read', async () => {
    await actAs(db, owner);
    const old: Behaviour = { ...empty, dismissed: [{ card: 'insight', until: '2026-12-01T00:00:00.000Z' }] };
    const r = await saveDismissal(client, old, 'roadmap', 'not_now', NOW);
    expect(r.behaviour.dismissed.map(d => d.card)).toEqual(['roadmap']);
    expect((await loadDismissals(client, owner, new Date('2026-12-22T00:00:00.000Z'))).dismissed).toEqual([]);
  });
  it('class work (next class, celebration) cannot be hidden and nothing is written', async () => {
    await actAs(db, owner);
    expect(await saveDismissal(client, empty, 'nextClass', 'not_now', NOW)).toEqual({ ok: false, behaviour: empty, error: 'Class work cannot be hidden.' });
    expect(await loadDismissals(client, owner, NOW)).toEqual({ ok: true, dismissed: [] });
  });
  it('a failed save keeps the card visible (returns the old behaviour)', async () => {
    const broken = { rpc: async () => ({ data: null, error: { message: 'offline' } }) };
    expect(await saveDismissal(broken, empty, 'tryThis', 'not_now', NOW)).toEqual({ ok: false, behaviour: empty, error: 'Could not save. The card stays for now.' });
  });
  it('malformed stored prefs are ignored, unknown cards dropped (fail safe: cards show)', () => {
    expect(dismissalsFromPrefs(null, NOW)).toEqual([]);
    expect(dismissalsFromPrefs({ dismissed: 'x' }, NOW)).toEqual([]);
    expect(dismissalsFromPrefs({ dismissed: [{ card: 'hack', until: '2027-01-01T00:00:00.000Z' }, { card: 'tryThis', until: 'never' }, { card: 'page', until: '2027-01-01T00:00:00.000Z' }] }, NOW))
      .toEqual([{ card: 'page', until: '2027-01-01T00:00:00.000Z' }]);
  });
  it('dismissals are private to the coach; anon cannot read them', async () => {
    await actAs(db, owner); await saveDismissal(client, empty, 'tryThis', 'not_now', NOW);
    await actAs(db, other); expect(await loadDismissals(client, owner, NOW)).toEqual({ ok: true, dismissed: [] });
    await actAs(db, null); expect(await loadDismissals(client, owner, NOW)).toMatchObject({ ok: false, dismissed: [] });
  });
});
