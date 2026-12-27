// Validates 202612231110_v6_copy_admin_fixes.sql and 202612231120_v6_copy_rules.sql over the first version of the copy admin, on a DISPOSABLE in-memory database only.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const page = createRequire(import.meta.url)('../public/admin/copy.js');
const file = (name: string) => readFileSync(`supabase/candidates/${name}.sql`, 'utf8');
const FIXES = file('202612231110_v6_copy_admin_fixes'), RULES = file('202612231120_v6_copy_rules');
const seed = JSON.parse(readFileSync('public/admin/copy-seed.json', 'utf8')).lines as any[];
const OLD_MAX: Record<string, number> = { 'page.headline': 70, 'page.about': 180, 'roadmap.title': 44, 'poster.headline': 60 };
const oldMax = (l: any) => { const [kind, slot] = l.id.split('|'); return kind === 'theme' ? OLD_MAX[slot] : kind === 'tone' ? 100 : l.max; };
const [founder, ana] = [1, 2].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const HEAD = 'theme|page.headline|drawing.studio-peach|playful', LONG = 'theme|page.headline|drawing.studio-peach|friendly', KEPT = 'A founder wrote this headline before the limit was lowered.';
let db: PGlite;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const run = async (q: string, a: unknown[] = []) => { try { return { rows: (await db.query<any>(q, a)).rows, error: '' }; } catch (e: any) { return { rows: [] as any[], error: String(e.code) }; } };
const line = async (id: string) => (await run('select public.library_copy_list() x')).rows[0].x.find((l: any) => l.id === id);
const save = async (id: string, options: string[], seen?: string) => run('select public.library_copy_save($1,$2,1,$3) x', [id, JSON.stringify(options), seen ?? (await line(id)).at]);
const row = (vars: string[]) => JSON.stringify([{ id: 'app|fixture.vars', vars, max: 40, options: ['Fine'] }]);
const problem = async (t: string) => { await db.exec('reset role'); return (await db.query<any>(`select coach_private.library_text_problem($1,'{name}',40) x`, [t])).rows[0].x; };
const functions = async () => { await db.exec('reset role'); return (await db.query<any>(`select p.oid::regprocedure::text f, p.prosecdef d, p.proconfig c, p.proacl::text a, has_function_privilege('anon', p.oid, 'execute') anon from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname like 'library%' and n.nspname in ('public','coach_private') order by 1`)).rows; };
let before: any[], after: any[], sinceMax: Record<string, string>;

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612231000_content_library']) await db.exec(file(f));
  await db.exec(file('202612231100_copy_admin').replaceAll('P0409', '40001'));   // as first applied to the development database
  for (const u of [founder, ana]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${u.slice(-1)}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1)', [founder]);
  await as(founder); for (const part of page.parts(seed.map(l => ({ ...l, max: oldMax(l) })))) expect((await run('select public.library_copy_sync($1)', [JSON.stringify(part)])).error).toBe('');
  expect((await save(LONG, [KEPT])).error).toBe('');
  sinceMax = Object.fromEntries((await run('select public.library_copy_list() x')).rows[0].x.map((l: any) => [l.id, l.at]));
  before = await functions(); for (const sql of [FIXES, FIXES, RULES, RULES]) await db.exec(sql); after = await functions();   // twice: re-runnable
});

describe('202612231110: fixes to the copy admin', () => {
  it('S1: a placeholder name can only be a plain word, never markup', async () => {
    await as(founder);
    for (const bad of [['<img src=x onerror=alert(1)>'], ['name', '"><b>'], ['a b'], ['x'.repeat(31)]]) expect((await run('select public.library_copy_sync($1)', [row(bad)])).error, bad.join()).toBe('23514');
    expect((await run('select public.library_copy_sync($1) x', [row(['name', 'week_2'])])).rows[0]?.x).toBe(1);
  });
  it('S2: a stale save answers P0409, which the hosted server never retries, and no function still raises 40001', async () => {
    await as(founder); expect((await save(HEAD, ['Three'], '2020-01-01T00:00:00Z')).error).toBe('P0409');
    await db.exec('reset role'); expect((await run(`select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','coach_private') and p.prosrc like '%40001%'`)).rows).toEqual([]);
    expect(file('202612231100_copy_admin')).not.toContain("'40001'");
  });
  it('the functions keep their grants, security mode and search_path', () => { expect(before.length).toBeGreaterThan(8); expect(after).toEqual(expect.arrayContaining(before)); });
});

describe('202612231120: wording rules', () => {
  it('M1: a line needs at least one letter or number of its own', async () => {
    for (const bad of ['{name}', '{name} !', '\u200b', '\u00a0', '\u3164', '👋', '…']) expect(await problem(bad), JSON.stringify(bad)).toBeTruthy();
    for (const good of ['Hi {name}', '4', 'नमस्ते {name}', '{name} é']) expect(await problem(good), good).toBeNull();
    for (const l of seed) for (const o of l.options) expect((await db.query<any>('select coach_private.library_text_problem($1,$2,$3) x', [o, l.vars, l.max])).rows[0].x, l.id).toBeNull();
  });
  it('M2: every line already loaded gets the limit the shipped wording is checked against', async () => {
    await as(founder); const now = Object.fromEntries((await run('select public.library_copy_list() x')).rows[0].x.map((l: any) => [l.id, l]));
    for (const l of seed) if (l.id !== LONG) expect(now[l.id].max, l.id).toBe(l.max);
    expect([now[LONG].max, now[LONG].options]).toEqual([70, [KEPT]]);   // a founder's longer line is kept, so it never blocks Publish
    expect(now[HEAD].at).toBe(sinceMax[HEAD]);                          // an Admin page that is already open can still save
    expect((await save(HEAD, ['x'.repeat(51)])).error).toBe('22023');
  });
  it('M6: a coach cannot newly choose something no longer offered, but keeps what they had', async () => {
    await db.exec('reset role');
    await db.exec(`insert into public.coach_look(user_id,theme_id,tone_id) values ('${ana}','theme:drawing.ink-night','tone:friendly'); update public.library_item set offered = false where id in ('theme:drawing.ink-night','palette:drawing.rose')`);
    await as(ana);
    expect((await run(`update public.coach_look set palette_id='palette:drawing.rose' where user_id='${ana}'`)).error).toBe('23514');
    expect((await run(`update public.coach_look set tone_id='tone:playful' where user_id='${ana}'`)).error).toBe('');
    const upsert = (theme: string, palette: string) => run(`insert into public.coach_look(user_id,theme_id,palette_id) values ('${ana}','${theme}',${palette}) on conflict (user_id) do update set theme_id=excluded.theme_id, palette_id=excluded.palette_id`);
    expect((await upsert('theme:drawing.ink-night', `'palette:drawing.mint'`)).error).toBe('');
    expect((await upsert('theme:drawing.ink-night', `'palette:drawing.rose'`)).error).toBe('23514');
    expect((await upsert('theme:drawing.sketchbook', 'null')).error).toBe('');
    expect((await upsert('theme:drawing.ink-night', 'null')).error).toBe('23514');
    await db.exec('reset role'); await db.exec('update public.library_item set offered = true');
  });
});

describe('access', () => {
  it('M3: visitors cannot run any copy function, and every one pins its search_path', () => {
    expect(after.filter(f => f.f.startsWith('library_'))).toHaveLength(7);
    for (const f of after) { expect(f.c, f.f).toEqual(['search_path=""']); expect(f.anon, f.f).toBe(false); }
  });
  it('M3: loading lines refuses unsafe text', async () => {
    await as(founder);
    for (const bad of ['', 'Hi {nme}', 'a\nb', 'x'.repeat(41), '{name}']) expect((await run('select public.library_copy_sync($1)', [JSON.stringify([{ id: 'app|fixture.text', vars: ['name'], max: 40, options: ['Fine', bad] }])])).error, JSON.stringify(bad)).toBe('22023');
    expect(await line('app|fixture.text')).toBeUndefined();
  });
  it('S5: running the first file again never shows who published, or the note', async () => {
    await db.exec('reset role'); await db.exec(file('202612231000_content_library'));
    for (const who of [ana, null]) { await as(who); for (const c of ['*', 'published_by', 'note']) expect((await run(`select ${c} from public.library_release`)).error, c).toBe('42501'); expect((await run('select version, choices, published_at from public.library_release')).error).toBe(''); }
  });
});
