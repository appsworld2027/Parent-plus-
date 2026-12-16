// VIS-B: candidate 202612160700 lets coach_persona_save store teachStyle, ageGroup, teachingMode (prefs). DISPOSABLE in-memory DB only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { pgliteClient } from './persona-pglite';
import { loadPersona, savePersonaPatch } from '../../src/persona';

const owner = '00000000-0000-0000-0000-000000000001';
let db: PGlite;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202612131800_coach_persona', '202612160109_coach_persona_language', '202612160700_coach_persona_teaching_fields']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role'); await db.query('insert into auth.users(id) values ($1)', [owner]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec(`reset role; begin; set request.jwt.claim.sub='${owner}'; set role authenticated;`); });
afterEach(async () => { await db.exec('reset role; rollback'); });
const prefs = async () => (await db.query<{ prefs: Record<string, unknown> }>('select prefs from public.coach_persona')).rows[0]?.prefs;
const code = async (patch: string) => { await db.exec('savepoint s'); let c = 'ok'; try { await db.query(`select public.coach_persona_save('${patch}'::jsonb)`); } catch (e) { c = String((e as { code?: string }).code); } await db.exec('rollback to savepoint s; release savepoint s'); return c; };

describe('coach_persona_save teaching fields (VIS-B)', () => {
  it('stores each field, loads it back, and null resets it to not set', async () => {
    const c = pgliteClient(db);
    expect(await savePersonaPatch(c, { teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' })).toEqual({ ok: true });
    expect(await prefs()).toMatchObject({ teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' });
    expect((await loadPersona(c, owner)).teaching).toEqual({ teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' });
    expect(await savePersonaPatch(c, { teachStyle: null })).toEqual({ ok: true });
    expect(await prefs()).not.toHaveProperty('teachStyle'); expect(await prefs()).toMatchObject({ ageGroup: '5_7' });
  });
  it('refuses values outside the lists (22023) and leaves stored values unchanged', async () => {
    await db.query(`select public.coach_persona_save('{"teachStyle":"calm"}'::jsonb)`);
    for (const p of ['{"teachStyle":"wild"}', '{"teachStyle":3}', '{"ageGroup":"2_3"}', '{"ageGroup":"MIXED"}', '{"teachingMode":"cave"}', '{"teachingMode":{}}']) expect(await code(p)).toBe('22023');
    expect(await prefs()).toEqual({ teachStyle: 'calm' });
  });
  it('the function is SECURITY INVOKER with an empty search_path, and only signed-in coaches can execute it', async () => {
    await db.exec('reset role');
    const f = (await db.query<{ prosecdef: boolean; cfg: string[] | null }>(`select prosecdef, proconfig as cfg from pg_proc where oid = 'public.coach_persona_save(jsonb)'::regprocedure`)).rows[0];
    expect(f.prosecdef).toBe(false); expect(f.cfg).toContain('search_path=""');
    const can = async (role: string) => (await db.query<{ ok: boolean }>(`select has_function_privilege('${role}', 'public.coach_persona_save(jsonb)', 'execute') as ok`)).rows[0].ok;
    expect(await can('anon')).toBe(false); expect(await can('authenticated')).toBe(true); expect(await can('public')).toBe(false);
  });
  it('re-running the candidate restores the lockdown even if anon or public had been granted (the revoke/grant lines work)', async () => {
    await db.exec('reset role');
    await db.exec('revoke all on function public.coach_persona_save(jsonb) from authenticated; grant execute on function public.coach_persona_save(jsonb) to public, anon');
    const can = async (role: string) => (await db.query<{ ok: boolean }>(`select has_function_privilege('${role}', 'public.coach_persona_save(jsonb)', 'execute') as ok`)).rows[0].ok;
    expect(await can('anon')).toBe(true); // the opened state is real, so the next assertions are meaningful
    await db.exec(readFileSync('supabase/candidates/202612160700_coach_persona_teaching_fields.sql', 'utf8'));
    expect(await can('anon')).toBe(false); expect(await can('public')).toBe(false); expect(await can('authenticated')).toBe(true);
  });
  it.each([['teachStyle', 'zz'], ['ageGroup', 'zz'], ['teachingMode', 'zz']])('a direct bad write of %s is refused by the table check (23514)', async (k, v) => {
    await db.exec('savepoint d'); let c = 'ok';
    try { await db.query(`insert into public.coach_persona(user_id, prefs) values ($1, jsonb_build_object('${k}', '${v}'))`, [owner]); } catch (e) { c = String((e as { code?: string }).code); }
    await db.exec('rollback to savepoint d; release savepoint d'); expect(c).toBe('23514');
    await db.query(`insert into public.coach_persona(user_id) values ($1) on conflict do nothing`, [owner]);
    await db.exec('savepoint e'); c = 'ok';
    try { await db.query(`update public.coach_persona set prefs = jsonb_build_object('${k}', '${v}')`); } catch (e) { c = String((e as { code?: string }).code); }
    await db.exec('rollback to savepoint e; release savepoint e'); expect(c).toBe('23514');
  });
  it('a direct bad write is refused by the table check, and other keys still work alongside', async () => {
    await db.query(`select public.coach_persona_save('{"themeKey":"rose","language":"hi","teachingMode":"online"}'::jsonb)`);
    expect((await db.query<{ theme_key: string; language: string }>('select theme_key, language from public.coach_persona')).rows[0]).toEqual({ theme_key: 'rose', language: 'hi' });
    await db.exec('savepoint t'); let c = 'ok';
    try { await db.query(`update public.coach_persona set prefs = prefs || '{"ageGroup":"x"}'::jsonb`); } catch (e) { c = String((e as { code?: string }).code); }
    await db.exec('rollback to savepoint t; release savepoint t'); expect(c).toBe('23514');
  });
});
