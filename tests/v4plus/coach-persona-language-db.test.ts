// 1.09: candidate 202612160109 lets coach_persona_save store language ('en' | 'hi') and nothing else. DISPOSABLE in-memory DB only. Fictional data only.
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
  await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612160109_coach_persona_language.sql', 'utf8'));
  await db.exec('reset role'); await db.query('insert into auth.users(id) values ($1)', [owner]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec(`reset role; begin; set request.jwt.claim.sub='${owner}'; set role authenticated;`); });
afterEach(async () => { await db.exec('reset role; rollback'); });
const lang = async () => (await db.query<{ language: string }>('select language from public.coach_persona')).rows[0]?.language;

describe('coach_persona_save language (1.09)', () => {
  it('stores hi, switches back to en, and null resets to en', async () => {
    const c = pgliteClient(db);
    expect(await savePersonaPatch(c, { language: 'hi' })).toEqual({ ok: true }); expect(await lang()).toBe('hi');
    expect((await loadPersona(c, owner)).persona?.language).toBe('hi');
    expect(await savePersonaPatch(c, { language: 'en' })).toEqual({ ok: true }); expect(await lang()).toBe('en');
    await savePersonaPatch(c, { language: 'hi' }); await savePersonaPatch(c, { language: null }); expect(await lang()).toBe('en');
  });
  it('refuses any other value at the server too (22023), and the stored value is unchanged', async () => {
    await db.query(`select public.coach_persona_save('{"language":"hi"}'::jsonb)`);
    for (const v of ['"fr"', '42', '"HI"', '{}', '""']) {
      await db.exec('savepoint s');
      let code = 'ok'; try { await db.query(`select public.coach_persona_save('{"language":${v}}'::jsonb)`); } catch (e) { code = String((e as { code?: string }).code); }
      await db.exec('rollback to savepoint s; release savepoint s');
      expect(code).toBe('22023');
    }
    expect(await lang()).toBe('hi');
  });
  it('other keys still work alongside, and the table check still refuses a direct bad write', async () => {
    await db.query(`select public.coach_persona_save('{"themeKey":"rose","language":"hi"}'::jsonb)`);
    expect((await db.query<{ theme_key: string; language: string }>('select theme_key, language from public.coach_persona')).rows[0]).toEqual({ theme_key: 'rose', language: 'hi' });
    await db.exec('savepoint t'); let code = 'ok';
    try { await db.query(`update public.coach_persona set language='fr'`); } catch (e) { code = String((e as { code?: string }).code); }
    await db.exec('rollback to savepoint t; release savepoint t'); expect(code).toBe('23514');
  });
});
