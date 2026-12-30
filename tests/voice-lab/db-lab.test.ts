// supabase/candidates/202612301000_voice_lab.sql on a DISPOSABLE in-memory database: who may do what, the count of a day, prompt versions, the choice, the way back (VL-G-01, 04, VL-H-02, VL-E-12). Two calls at one moment need a real PostgreSQL: db-race.sh.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LAB, SERVICES } from '../../supabase/functions/_shared/voice-lab/contract';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { COACH, FOUNDER, GOOD, json, lab, sound, wav } from './server-support';

const FILE = 'supabase/candidates/202612301000_voice_lab', TABLES = ['voice_lab_uses', 'voice_lab_prompts', 'voice_lab_choices'], NONE = '00000000-0000-4000-8000-00000000000f';
const CALLS: [string, unknown[]][] = [['voice_lab_use($1,$2)', [FOUNDER, 'groq']], ['voice_lab_state()', []], ['voice_lab_prompt_list()', []], ['voice_lab_prompt_save($1,$2,$3)', [FOUNDER, 'A', 'x']], ['voice_lab_prompt_delete($1)', [NONE]], ['voice_lab_choice_read()', []], ['voice_lab_choice_save($1,$2,$3,$4,$5,$6)', [FOUNDER, 'raw', 'shruti', null, 'groq', null]]];
let db: PGlite;
const as = async (role: string, user = '') => { await db.exec('reset role'); await db.exec(`select set_config('request.jwt.claim.sub', '${user}', false)`); if (role) await db.exec(`set role ${role}`); };
const run = async (q: string, a: unknown[] = []) => { try { return { x: (await db.query<any>(`select public.${q} x`, a)).rows[0]?.x, error: '', hint: '', say: '' }; } catch (e: any) { return { x: undefined, error: String(e.code), hint: String(e.hint ?? ''), say: `${e.message} ${e.detail ?? ''}` }; } };
const use = (service = 'groq', user = FOUNDER) => run('voice_lab_use($1,$2)', [user, service]), save = (name: string, text = 'x', user = FOUNDER) => run('voice_lab_prompt_save($1,$2,$3)', [user, name, text]);
const choose = (prompt: string | null, user = FOUNDER, more: unknown[] = ['raw', 'shruti', 'groq-whisper', 'groq']) => run('voice_lab_choice_save($1,$2,$3,$4,$5,$6)', [user, ...more, prompt]);
/** The clock of this in-memory database moves in whole milliseconds (a real one in microseconds), so two saves can bear one time, and the list then goes by id. Waits until the database itself says a later time. */
const later = async (at: string) => { while (!(await db.query<any>('select clock_timestamp() > $1::timestamptz x', [at])).rows[0].x) await new Promise(ok => setTimeout(ok, 1)); };

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  // As on the hosted database: whatever is new belongs to everyone until it is taken away.
  await db.exec('alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on sequences to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;');
  for (const [u, e] of [[FOUNDER, 'f'], [COACH, 'c']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1)', [FOUNDER]);
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(`${FILE}.sql`, 'utf8'));
});
beforeEach(async () => { await as(''); await db.exec(`truncate ${TABLES.map(t => `public.${t}`).join()}`); await as('service_role'); });

describe('who may (VL-H-02)', () => {
  const people = [['anon', ''], ['authenticated', COACH], ['authenticated', FOUNDER], ['service_role', '']] as const;
  it('no role reads or writes a table, not even the server’s own', async () => {
    await save('Mine'); for (const [role, user] of people) { await as(role, user); for (const t of TABLES) for (const q of [`select * from public.${t}`, `insert into public.${t} default values`, `update public.${t} set ${t === 'voice_lab_uses' ? 'day=day' : 'at=now()'}`, `delete from public.${t}`, `truncate public.${t}`]) await expect(db.query(q), `${role} ${q}`).rejects.toMatchObject({ code: '42501' }); await expect(db.query("select nextval('public.voice_lab_choices_id_seq')")).rejects.toMatchObject({ code: '42501' }); }
    await as(''); const t = await db.query<any>("select relname, relrowsecurity rls, (select count(*)::int from pg_policy p where p.polrelid = c.oid) n from pg_class c where relname = any($1)", [TABLES]); expect(t.rows).toHaveLength(3); for (const r of t.rows) expect([r.rls, r.n]).toEqual([true, 0]);
  });
  it('the functions belong to the server alone, also when a founder is signed in', async () => { for (const [role, user] of people.slice(0, 3)) { await as(role, user); for (const [q, a] of CALLS) expect((await run(q, a)).error, `${role} ${q}`).toBe('42501'); } await as('service_role'); for (const [q, a] of CALLS) expect((await run(q, a)).error, q).toBe(q.includes('delete') ? 'P0002' : ''); });
  it('every function of the file is in this list, runs as its owner and looks nowhere by itself', async () => { await as(''); const { rows } = await db.query<any>("select n.nspname s, proname, prosecdef d, proconfig c from pg_proc p join pg_namespace n on n.oid = pronamespace where proname like 'voice_lab%' and n.nspname = 'public'"); expect(rows.map(r => r.proname).sort()).toEqual(CALLS.map(c => c[0].split('(')[0]).sort()); for (const r of rows) { expect(r.d).toBe(true); expect(r.c).toEqual(['search_path=""']); } });
  it('someone who is no admin is refused by the function itself, and nothing is written', async () => { for (const u of [COACH, NONE, null]) for (const r of [await use('groq', u as string), await save('A', 'x', u as string), await choose(null, u as string)]) expect(r).toMatchObject({ error: '42501', hint: 'admin' }); await as(''); for (const t of TABLES) expect((await db.query<any>(`select count(*)::int n from public.${t}`)).rows[0].n).toBe(0); });
});
describe('the count of a day', () => {
  it('20 for each service, the 21st is refused and changes nothing (VL-G-01)', async () => {
    for (let i = 1; i <= LAB.usesPerDay; i++) expect((await use()).x).toEqual({ cloudflare: 20, groq: 20 - i, sarvam: 20 }); expect(await use()).toMatchObject({ error: 'P0409', hint: 'limit' }); expect((await use('sarvam')).x).toEqual({ cloudflare: 20, groq: 0, sarvam: 19 }); expect((await run('voice_lab_state()')).x).toEqual({ left: { cloudflare: 20, groq: 0, sarvam: 19 }, day: new Date().toISOString().slice(0, 10) });
  });
  it('a new day begins at 20 again (VL-G-04)', async () => { for (let i = 0; i < 20; i++) await use(); await as(''); await db.exec("update public.voice_lab_uses set day = day - 1"); await as('service_role'); expect((await run('voice_lab_state()')).x.left.groq).toBe(20); expect((await use()).x.groq).toBe(19); });
  it('the day is that of UTC, wherever the session lives', async () => { const day = (await db.query<any>("select (now() at time zone 'utc')::date::text d")).rows[0].d; for (const z of ['Pacific/Kiritimati', 'Etc/GMT+12']) { await db.exec(`set timezone = '${z}'`); await use(); expect((await run('voice_lab_state()')).x.day).toBe(day); } await db.exec("set timezone = 'UTC'"); expect((await run('voice_lab_state()')).x.left.groq).toBe(18); });
  it('only the three services', async () => { for (const s of ['gemini', '', null, 'Groq']) expect((await use(s as string)).error).toBe('22023'); for (const s of SERVICES) expect((await use(s)).error).toBe(''); });
});
describe('prompt versions (VL-E-12)', () => {
  it('saved, listed newest first, deleted', async () => { const a = (await save('First', 'ä । 1')).x; await later(a.at); const b = (await save('Second')).x; expect(a).toEqual({ id: expect.any(String), name: 'First', instruction: 'ä । 1', at: expect.any(String) }); expect((await run('voice_lab_prompt_list()')).x).toEqual([b, a]); expect((await run('voice_lab_prompt_delete($1)', [a.id])).x).toBe(a.id); expect((await run('voice_lab_prompt_list()')).x).toEqual([b]); expect((await run('voice_lab_prompt_delete($1)', [a.id])).error).toBe('P0002'); });
  it('two of the same moment keep one order, by their id', async () => { const ids = []; for (const n of ['P1', 'P2', 'P3', 'P4', 'P5']) ids.push((await save(n)).x.id); await as(''); await db.exec("update public.voice_lab_prompts set at = '2026-12-30T10:00:00Z'"); await as('service_role'); for (let i = 0; i < 2; i++) expect((await run('voice_lab_prompt_list()')).x.map((v: any) => v.id)).toEqual([...ids].sort()); });
  it('the same name, large or small letters, is taken', async () => { await save('Shorter'); for (const n of ['Shorter', 'SHORTER', ' shorter ']) expect(await save(n)).toMatchObject({ error: 'P0409', hint: 'taken' }); });
  it('at most 50', async () => { for (let i = 0; i < LAB.prompts; i++) expect((await save(`P${i}`)).error).toBe(''); expect(await save('More')).toMatchObject({ error: 'P0409', hint: 'many' }); });
  it.each([['', 'x'], ['  ', 'x'], ['secretname'.repeat(7), 'x'], ['A', ''], ['A', ' '], ['A', 'secrettext'.repeat(801)], [null, 'x'], ['A', null]])('a wrong length is refused before the row is made, without repeating it', async (n, t) => { const r = await save(n as string, t as string); expect(r.error).toBe('22023'); expect(r.say).not.toMatch(/secret/); });
  it('the longest that is allowed', async () => { expect((await save('n'.repeat(LAB.promptName), 'x'.repeat(LAB.instruction))).error).toBe(''); });
});
describe('the choice', () => {
  it('none at first; each saved one is added, the newest counts', async () => {
    expect((await run('voice_lab_choice_read()')).x).toBeNull(); const p = (await save('Mine')).x.id; await choose(null, FOUNDER, ['raw', 'a1', null, 'rules']); const c = (await choose(p)).x; expect(c).toEqual({ recorder: 'raw', transcriber: 'shruti', second: 'groq-whisper', feedback: 'groq', prompt: p, at: expect.any(String) }); expect((await run('voice_lab_choice_read()')).x).toEqual(c); await as(''); expect((await db.query<any>('select count(*)::int n from public.voice_lab_choices')).rows[0].n).toBe(2);
  });
  it('a version in the saved choice is not deleted; one of an older choice is', async () => { const p = (await save('Mine')).x.id; await choose(p); expect(await run('voice_lab_prompt_delete($1)', [p])).toMatchObject({ error: 'P0409', hint: 'in-use' }); await choose(null); expect((await run('voice_lab_prompt_delete($1)', [p])).x).toBe(p); expect((await run('voice_lab_choice_read()')).x.prompt).toBeNull(); });
  it('a version that is gone, an id that is none', async () => { expect((await choose(NONE)).error).toBe('P0002'); for (const more of [['Raw', 'a1', null, 'a1'], ['a', 'a1', null, 'a1'], [null, 'a1', null, 'a1'], ['a1', 'a1', 'secret text', 'a1'], ['a1', 'a1', null, 'x'.repeat(41)]]) { const r = await choose(null, FOUNDER, more); expect(r.error).toBe('22023'); expect(r.say).not.toMatch(/secret/); } });
  it('a founder’s account that goes takes nothing with it', async () => { await save('Mine'); await choose(null); await as(''); await db.exec('begin'); await db.query('delete from coach_private.provider_admins where user_id=$1', [FOUNDER]); await db.query('delete from auth.users where id=$1', [FOUNDER]); expect((await db.query<any>('select made_by from public.voice_lab_prompts union all select made_by from public.voice_lab_choices')).rows).toEqual([{ made_by: null }, { made_by: null }]); await db.exec('rollback'); });
});
it('the server function on this very database: caught calls are the count, and the 21st does not leave (VL-G-02)', async () => {
  const w = lab({ answer: () => json({ text: 'آج', segments: [{ start: 0, end: 1, text: 'آج' }] }), db: async (name, args) => { const names = Object.keys(args), r = await db.query<any>(`select public.${name}(${names.map((n, i) => `${n} => $${i + 1}`).join()}) x`, Object.values(args)).then(q => ({ ok: true, code: '', hint: '', body: q.rows[0].x }), (e: any) => ({ ok: false, code: String(e.code), hint: String(e.hint ?? ''), body: null })); return JSON.parse(JSON.stringify(r)); } });
  for (let i = 1; i <= 10; i++) { expect((await w.ask('transcribe', sound(wav(1)))).body).toMatchObject({ ok: true, left: { groq: 20 - 2 * i } }); expect(w.caught).toHaveLength(2 * i); }
  expect((await w.ask('transcribe', sound(wav(1)))).body).toEqual({ ok: false, code: 'LIMIT', left: { cloudflare: 20, groq: 0, sarvam: 20 } }); expect(w.caught).toHaveLength(20);
  for (const d of ['options', 'prompts', 'prompt-save', 'choice-save', 'choice'] as const) expect((await w.ask(d, GOOD[d]())).body, d).toMatchObject({ ok: true }); const id = (await w.ask('prompts')).body.versions[0].id; expect((await w.ask('prompt-save', GOOD['prompt-save']())).body).toEqual({ ok: false, code: 'TAKEN' });
  await w.ask('choice-save', { ...(GOOD['choice-save']() as object), prompt: id }); expect((await w.ask('prompt-delete', { id })).body).toEqual({ ok: false, code: 'IN_USE' }); expect((await w.ask('prompt-delete', { id: NONE })).body).toEqual({ ok: false, code: 'GONE' });
});
it('the way back takes everything away, and the file goes in again', async () => { await as(''); await db.exec(readFileSync(`${FILE}.down.txt`, 'utf8')); expect((await db.query<any>("select (select count(*)::int from pg_class where relname like 'voice_lab%') + (select count(*)::int from pg_proc where proname like 'voice_lab%') n")).rows[0].n).toBe(0); await db.exec(readFileSync(`${FILE}.sql`, 'utf8')); await as('service_role'); expect((await use()).x.groq).toBe(19); });
