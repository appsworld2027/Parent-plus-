// FB18 lane C: candidate 202612181000 lets coach_persona_save store profileSaved and languages (prefs). DISPOSABLE in-memory DB only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { pgliteClient } from './persona-pglite';
import { declaredLanguages, loadPersona, patchError, profileSaved, savePersonaPatch } from '../../src/persona';

const owner = '00000000-0000-0000-0000-000000000001';
let db: PGlite;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202612131800_coach_persona', '202612160109_coach_persona_language', '202612160700_coach_persona_teaching_fields', '202612181000_coach_persona_profile_saved']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role'); await db.query('insert into auth.users(id) values ($1)', [owner]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec(`reset role; begin; set request.jwt.claim.sub='${owner}'; set role authenticated;`); });
afterEach(async () => { await db.exec('reset role; rollback'); });
const prefs = async () => (await db.query<{ prefs: Record<string, unknown> }>('select prefs from public.coach_persona')).rows[0]?.prefs;
const code = async (patch: string) => { await db.exec('savepoint s'); let c = 'ok'; try { await db.query(`select public.coach_persona_save('${patch}'::jsonb)`); } catch (e) { c = String((e as { code?: string }).code); } await db.exec('rollback to savepoint s; release savepoint s'); return c; };

describe('coach_persona_save profileSaved and languages (FB18 lane C)', () => {
  it('stores the flag and the languages, loads them back through the persona readers, and null clears them', async () => {
    const c = pgliteClient(db);
    expect(await savePersonaPatch(c, { profileSaved: true, languages: ['en', 'ta'] })).toEqual({ ok: true });
    expect(await prefs()).toMatchObject({ profileSaved: true, languages: ['en', 'ta'] });
    const l = await loadPersona(c, owner);
    expect(profileSaved(l.prefs)).toBe(true); expect(declaredLanguages(l.prefs)).toEqual(['en', 'ta']);
    expect(await savePersonaPatch(c, { profileSaved: null, languages: null })).toEqual({ ok: true });
    expect(profileSaved((await loadPersona(c, owner)).prefs)).toBe(false);
  });
  it('refuses a false flag, unknown or empty or too many languages (22023) and keeps the stored values', async () => {
    await db.query(`select public.coach_persona_save('{"profileSaved":true,"languages":["en"]}'::jsonb)`);
    for (const p of ['{"profileSaved":false}', '{"profileSaved":"yes"}', '{"languages":["xx"]}', '{"languages":[]}', '{"languages":"en"}', '{"languages":[1]}',
      '{"languages":["en","hi","bn","mr","te","ta","gu","ur","kn","or","ml","pa","as","en"]}']) expect(await code(p)).toBe('22023');
    expect(await prefs()).toEqual({ profileSaved: true, languages: ['en'] });
  });
  it('the function stays SECURITY INVOKER, search_path empty, signed-in only', async () => {
    await db.exec('reset role');
    const f = (await db.query<{ prosecdef: boolean; cfg: string[] | null }>(`select prosecdef, proconfig as cfg from pg_proc where oid = 'public.coach_persona_save(jsonb)'::regprocedure`)).rows[0];
    expect(f.prosecdef).toBe(false); expect(f.cfg).toContain('search_path=""');
    const can = async (role: string) => (await db.query<{ ok: boolean }>(`select has_function_privilege('${role}', 'public.coach_persona_save(jsonb)', 'execute') as ok`)).rows[0].ok;
    expect(await can('anon')).toBe(false); expect(await can('public')).toBe(false); expect(await can('authenticated')).toBe(true);
  });
  it('earlier keys (teaching fields, language) still work after the candidate', async () => {
    expect(await code('{"teachStyle":"calm","language":"hi"}')).toBe('ok');
    expect(await code('{"teachStyle":"wild"}')).toBe('22023');
  });
  it('a direct bad write is refused by the table check (23514)', async () => {
    await db.query(`insert into public.coach_persona(user_id) values ($1) on conflict do nothing`, [owner]);
    for (const v of [`'{"profileSaved":false}'`, `'{"languages":[]}'`, `'{"languages":"en"}'`]) {
      await db.exec('savepoint e'); let c = 'ok';
      try { await db.query(`update public.coach_persona set prefs = ${v}::jsonb`); } catch (e) { c = String((e as { code?: string }).code); }
      await db.exec('rollback to savepoint e; release savepoint e'); expect(c).toBe('23514');
    }
  });
  it('client checks match: patchError refuses what the database refuses', () => {
    expect(patchError({ profileSaved: true, languages: ['en'] })).toBeNull();
    expect(patchError({ languages: [] })).toMatch(/at least one language/);
    expect(patchError({ languages: ['xx' as never] })).toMatch(/at least one language/);
    expect(patchError({ profileSaved: false as never })).toBe('Unknown profile flag.');
    expect(declaredLanguages({ languages: ['en', 'xx', 'en', 'ta'] })).toEqual(['en', 'ta']);
    expect(profileSaved({ profileSaved: 'true' })).toBe(false);
  });
});
