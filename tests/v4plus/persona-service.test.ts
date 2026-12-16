// W2.6 / W2.14 (requirements 16.01 unified coach data model, 1.05 coach type, 1.10 personalisation controls).
// src/persona/service.ts against supabase/candidates/202612131800_coach_persona.sql on a DISPOSABLE in-memory database.
// coach_persona is the one source for persona: edited values are stored, derived values are recomputed. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { loadPersona, resetPersona, saveDeclaredCoachType, savePersona } from '../../src/persona';
import { ananya } from './fixtures';
import { actAs, pgliteClient, uid } from './persona-pglite';

const [owner, other] = [1, 2].map(uid);
let db: PGlite;
let client: ReturnType<typeof pgliteClient>;
const base = { profileName: 'Ananya Rao', batches: ananya.batches, role: 'owner' as const };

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

describe('persona service (16.01)', () => {
  it('with no stored row, every value is suggested (derived), nothing is written', async () => {
    await actAs(db, owner);
    const r = await loadPersona(client, owner, base);
    expect(r.error).toBeUndefined();
    expect(r.persona).toMatchObject({ displayName: 'Ananya', primary: 'drawing', themeKey: 'peach', coachType: 'independent' });
    expect(r.persona!.provenance).toEqual({ displayName: 'inferred', expertise: 'inferred', coachType: 'inferred', avatar: 'inferred', themeKey: 'inferred' });
    expect(r.declaredCoachType).toBeNull();
    expect((await db.query('select 1 from public.coach_persona')).rows).toEqual([]);
  });
  it('the two-argument call in MODULE-CONTRACTS still works (derives from no batches)', async () => {
    await actAs(db, owner);
    expect((await loadPersona(client, owner)).persona).toMatchObject({ primary: 'general' });
  });
  it('saved edits come back declared; derived values are still recomputed (1.10)', async () => {
    await actAs(db, owner);
    expect(await savePersona(client, { displayName: 'Ananya Ma\'am', themeKey: 'rose', avatar: { style: 'female', prop: 'palette' } }, { roster: [], profileName: 'Ananya Rao' })).toEqual({ ok: true });
    const p = (await loadPersona(client, owner, base)).persona!;
    expect(p).toMatchObject({ displayName: 'Ananya Ma\'am', themeKey: 'rose', avatar: { style: 'female', prop: 'palette' }, primary: 'drawing' });
    expect(p.provenance).toMatchObject({ displayName: 'declared', themeKey: 'declared', avatar: 'declared', expertise: 'inferred' });
  });
  it('"Reset to suggested" restores the derived value for that field only (1.10)', async () => {
    await actAs(db, owner);
    await savePersona(client, { displayName: 'Ananya Ma\'am', themeKey: 'rose' }, { roster: [], profileName: 'Ananya Rao' });
    expect(await resetPersona(client, 'themeKey')).toEqual({ ok: true });
    const p = (await loadPersona(client, owner, base)).persona!;
    expect(p.themeKey).toBe('peach');
    expect(p.provenance.themeKey).toBe('inferred');
    expect(p.displayName).toBe('Ananya Ma\'am');
  });
  it('declared coach type is stored and read back, never inferred (W2.14, 1.05)', async () => {
    await actAs(db, owner);
    expect(await saveDeclaredCoachType(client, 'home_tutor')).toEqual({ ok: true });
    expect((await loadPersona(client, owner, base)).declaredCoachType).toBe('home_tutor');
    expect(await saveDeclaredCoachType(client, null)).toEqual({ ok: true });
    expect((await loadPersona(client, owner, base)).declaredCoachType).toBeNull();
    expect(await saveDeclaredCoachType(client, 'boss' as never)).toEqual({ ok: false, error: 'Choose one of the five coach types.' });
  });
  it('a refused save says so and changes nothing', async () => {
    await actAs(db, owner);
    expect(await savePersona(client, { displayName: '   ' }, { roster: [], profileName: 'Ananya Rao' })).toEqual({ ok: false, error: 'Enter a name of 1 to 40 characters.' });
    // QA #477 MEDIUM: a display name without the name context is refused (the child check is never silently off).
    expect(await savePersona(client, { displayName: 'Ananya' })).toEqual({ ok: false, error: 'Could not check this name. Try again.' });
    expect(await savePersona(client, { avatar: { style: 'robot' as never, prop: 'brush' } })).toMatchObject({ ok: false });
    expect(await savePersona(client, {})).toEqual({ ok: false, error: 'Nothing to save.' });
    expect((await db.query('select 1 from public.coach_persona')).rows).toEqual([]);
  });
  it('a failed read returns persona null with an error, so the app keeps the V4 look (fail closed)', async () => {
    await actAs(db, null);
    expect(await loadPersona(client, owner, base)).toEqual({ persona: null, declaredCoachType: null, teaching: { teachStyle: null, ageGroup: null, teachingMode: null }, prefs: {}, error: 'Could not load your look.' });
  });
  it('each coach reads only their own row', async () => {
    await actAs(db, owner); await savePersona(client, { themeKey: 'rose' });
    await actAs(db, other);
    expect((await loadPersona(client, owner, base)).persona!.themeKey).toBe('peach');
  });
  it('returns the stored prefs so the space flag and dismissals read the same row (one read)', async () => {
    await db.exec(`reset role; insert into public.coach_persona(user_id, prefs) values ('${owner}', '{"space": true, "coachType": "part_time"}')`);
    await actAs(db, owner);
    const r = await loadPersona(client, owner, base);
    expect(r.prefs).toEqual({ space: true, coachType: 'part_time' });
    expect(r.declaredCoachType).toBe('part_time');
  });
});
