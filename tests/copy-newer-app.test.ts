// A later app improves its own wording: the new words must reach the database, and a founder's own words must stay (supabase/candidates/202612253000_v6_wording_from_newer_app.sql).
// On a DISPOSABLE in-memory database only.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildSeed } from '../scripts/build-copy-seed.mjs';
import { supabaseDatabase } from './support/supabaseDatabase';

const page = createRequire(import.meta.url)('../public/admin/copy.js'), TEXT = readFileSync('public/admin/copy-seed.json', 'utf8'), SEED = JSON.parse(TEXT) as { version: number; lines: any[] };
const [founder, coach, unverified] = [1, 2, 3].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const A = 'app|fixture.a', B = 'app|fixture.b';
const row = (id: string, options: string[], more = {}) => ({ id, place: 'Today', label: '', vars: ['name'], max: 40, sort: 1, options, ...more });
let db: PGlite;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const run = async (q: string, a: unknown[] = []) => { await db.exec('savepoint s'); try { const rows = (await db.query<any>(q, a)).rows; await db.exec('release savepoint s'); return { x: rows[0]?.x, error: '', message: '' }; } catch (e: any) { await db.exec('rollback to savepoint s'); return { x: undefined as any, error: String(e.code), message: String(e.message) }; } };
const update = (version: unknown, rows: unknown) => run('select public.library_copy_update($1,$2) x', [version, JSON.stringify(rows)]);
const list = async () => (await run('select public.library_copy_list() x')).x as any[];
const line = async (id: string) => (await list()).find(l => l.id === id);
const save = async (id: string, options: string[], live = 1) => { const r = await run('select public.library_copy_save($1,$2,$3,$4) x', [id, JSON.stringify(options), live, (await line(id)).at]); expect(r.message).toBe(''); };
const publish = async () => { const r = await run(`select public.library_copy_publish('') x`); expect(r.message).toBe(''); return (await run('select copy x from public.library_release order by version desc limit 1')).x; };

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612231000_content_library', '202612231100_copy_admin', '202612231110_v6_copy_admin_fixes', '202612231120_v6_copy_rules', '202612252600_v6_wording_first_undo', '202612253000_v6_wording_from_newer_app', '202612253000_v6_wording_from_newer_app']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const [u, e, ok] of [[founder, 'f', true], [coach, 'c', true], [unverified, 'u', false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [founder, unverified]);
}, 120_000);
beforeEach(async () => { await db.exec('rollback; reset role; begin'); await as(founder); expect((await update(5, [row(A, ['Old words']), row(B, ['Same words'])])).x).toBe(2); });
afterAll(async () => { await db?.close(); });

describe('a newer app reaches the database', () => {
  it('a line of placeholders and signs only is a frame, not wording: it is not offered, and the lines beside it keep their place', () => {
    const app = SEED.lines.filter((l) => l.id.startsWith('app|')), bare = (t: string) => t.replace(/\{[^{}]*\}/g, '');
    expect(app.filter((l) => l.options.some((o: string) => !/[\p{L}\p{N}]/u.test(bare(o)))).map((l) => l.id)).toEqual([]);
    expect(app.some((l) => l.id === 'app|chist.overview')).toBe(true); expect(new Set(SEED.lines.map((l) => l.sort)).size).toBe(SEED.lines.length);
  });
  it('a line nobody touched takes the new words, and the next Publish sends them', async () => {
    await publish(); expect((await update(6, [row(A, ['New words']), row(B, ['Same words'])])).x).toBe(1);
    expect(await line(A)).toMatchObject({ options: ['New words'], live: 1, shipped: ['New words'], v: 6, inApp: 'Old words' }); expect((await publish())[A]).toBe('New words');
  });
  it('a founder’s own words stay, whatever the app says now; "came with the app" is the new wording', async () => {
    await save(A, ['My words']); await save(B, ['Same words', 'My second'], 2); await publish();
    expect((await update(6, [row(A, ['New words']), row(B, ['Newer same'])])).x).toBe(2);
    expect(await line(A)).toMatchObject({ options: ['My words'], live: 1, shipped: ['New words'] }); expect(await line(B)).toMatchObject({ options: ['Same words', 'My second'], live: 2, shipped: ['Newer same'] });
    expect((await run('select public.library_copy_restore(0) x')).message).toBe(''); expect((await run('select copy x from public.library_release order by version desc limit 1')).x).toEqual({ [A]: 'New words', [B]: 'Newer same' });
  });
  it('a founder wrote another version but still uses the app’s words: those are renewed, the other version stays', async () => {
    await save(A, ['My idea', 'Old words'], 2); await update(6, [row(A, ['New words'])]); expect(await line(A)).toMatchObject({ options: ['My idea', 'New words'], live: 2 });
    await save(B, ['Same words', 'Newer same', 'Mine'], 1); await update(6, [row(B, ['Newer same'])]); expect(await line(B)).toMatchObject({ options: ['Newer same', 'Newer same', 'Mine'], live: 1 });
    await update(7, [row(B, ['Newest same'])]); expect((await line(B)).options, 'an idea the app took over and then changed is still there (P266)').toEqual(['Newest same', 'Newer same', 'Mine']);
  });
  it('a founder who chose another of the app’s own versions keeps that choice', async () => {
    await update(6, [row(A, ['One', 'Two'])]); await save(A, ['One', 'Two'], 2); await update(7, [row(A, ['Uno', 'Dos'])]); expect(await line(A)).toMatchObject({ options: ['One', 'Two'], live: 2, shipped: ['Uno', 'Dos'] });
  });
  it('a founder’s sentence that the app took over stays the founder’s when the app changes that line later (P266)', async () => {
    await save(A, ['Mine']); await publish(); await update(6, [row(A, ['Mine'])]); expect((await line(A)).options).toEqual(['Mine']);
    await save(A, ['Mine', 'An idea for later'], 1); await update(7, [row(A, ['App changed it'])]); // writing another version beside it changes nothing about whose words are in use
    expect(await line(A)).toMatchObject({ options: ['Mine', 'An idea for later'], live: 1, shipped: ['App changed it'], inApp: 'Mine' }); await save(B, ['Same words, mine']); expect((await publish())[A], 'the next release holds it too').toBe('Mine');
  });
  it('a founder who chooses the app’s own words again gets the app’s later changes again', async () => {
    await save(A, ['Mine', 'Old words'], 1); await save(A, ['Mine', 'Old words'], 2); await update(6, [row(A, ['New words'])]); expect(await line(A)).toMatchObject({ options: ['Mine', 'New words'], live: 2 });
  });
  it('words written before this file was run are known as the founder’s', async () => {
    await save(A, ['Mine']); await db.exec('reset role'); await db.exec('alter table public.library_copy disable trigger library_copy_whose; update public.library_copy set founders = false; alter table public.library_copy enable trigger library_copy_whose'); await db.exec(readFileSync('supabase/candidates/202612253000_v6_wording_from_newer_app.sql', 'utf8')); await as(founder);
    await update(6, [row(A, ['Mine'])]); await update(7, [row(A, ['App changed it'])]); expect((await line(A)).options).toEqual(['Mine']);
  });
  it('an older page never brings old words back; the same words again change nothing, so an open page can still save', async () => {
    await update(7, [row(A, ['New words'])]); const at = (await line(A)).at; expect((await update(6, [row(A, ['Old words'])])).x).toBe(0); expect((await update(7, [row(A, ['New words'])])).x).toBe(0); expect(await line(A)).toMatchObject({ options: ['New words'], v: 7, at });
    expect((await update(7, [row(A, ['Newest words'])])).x, 'two branches with the same number').toBe(1);
  });
  it('place, placeholders and room follow the app; a founder’s longer line keeps its room, so nothing is cut', async () => {
    await save(A, ['x'.repeat(38)]); await update(6, [row(A, ['Hi {who}'], { place: 'Menu', label: 'Title', vars: ['who'], max: 20 }), row(B, ['Hi {who}'], { vars: ['who'], max: 20 })]);
    expect(await line(A)).toMatchObject({ place: 'Menu', label: 'Title', vars: ['who'], max: 38, options: ['x'.repeat(38)] }); expect(await line(B)).toMatchObject({ max: 20, options: ['Hi {who}'] });
  });
  it('the earlier way of loading still works beside it', async () => { expect((await run('select public.library_copy_sync($1) x', [JSON.stringify([row(A, ['Ignored']), row('app|fixture.c', ['Third'])])])).x).toBe(1); expect((await line(A)).options).toEqual(['Old words']); expect((await line('app|fixture.c')).v).toBe(0); });
});

describe('who may, and what is refused', () => {
  it('only a confirmed admin', async () => { for (const u of [null, coach, unverified]) { await as(u); expect((await update(9, [row(A, ['Bad'])])).error, String(u)).toBe('42501'); } await db.exec('reset role'); expect((await run(`select has_function_privilege('anon','public.library_copy_update(int,jsonb)','execute') x`)).x).toBe(false); });
  it('unsafe or empty words, a wrong number and anything that is not a list; nothing is loaded in part', async () => {
    for (const bad of ['', 'Hi {nme}', 'a\nb', 'x'.repeat(41), '{name}']) expect((await update(6, [row(B, ['New words']), row(A, [bad])])).error, JSON.stringify(bad)).toBe('22023');
    for (const v of [0, -1, null, 100_001]) expect((await update(v, [row(A, ['New words'])])).error, String(v)).toBe('22023');
    for (const bad of [{}, 'x', null, [row(A, [])], [{ ...row(A, ['x']), options: 'x' }], [{ ...row(A, ['x']), options: [5] }], [{ ...row(A, ['Fine']), vars: 'x' }], Array.from({ length: 2001 }, () => row(A, ['Fine']))]) expect((await update(6, bad)).error, JSON.stringify(bad)?.slice(0, 60)).toBe('22023');
    expect((await line(B)).options).toEqual(['Same words']);
  });
});

describe('the wording file and the page', () => {
  it('the whole wording of the app loads, and the page then finds nothing left to send', async () => {
    for (const part of page.parts(SEED.lines)) expect((await update(SEED.version, part)).message).toBe(''); const known = Object.fromEntries((await list()).map(l => [l.id, l]));
    expect(SEED.lines.filter(l => page.newer(l, known[l.id], SEED.version))).toEqual([]);
  });
  it('the page sends what is missing or changed, and never what a newer page loaded', () => {
    const l = SEED.lines[0], known = { ...l, shipped: l.options, v: 4 }; expect(page.newer(l, undefined, 4)).toBe(true); expect(page.newer(l, known, 4)).toBe(false);
    for (const change of [{ shipped: ['x'] }, { place: 'x' }, { label: 'x' }, { vars: [] }, { max: l.max - 1 }, { max: l.max + 1 }]) { expect(page.newer(l, { ...known, ...change }, 4), JSON.stringify(change)).toBe(true); expect(page.newer(l, { ...known, ...change, v: 5 }, 4)).toBe(false); }
    expect(page.newer(l, { ...known, options: ['x'.repeat(l.max + 5)], max: l.max + 5 }, 4), 'a founder’s longer line').toBe(false);
  });
  it('the number of the file goes up when a line changes, and only then', () => {
    expect(SEED.version).toBeGreaterThan(0); expect(buildSeed('src/library/data', TEXT)).toBe(TEXT);
    const earlier = JSON.stringify({ ...SEED, lines: SEED.lines.map((l, i) => (i ? l : { ...l, options: ['Earlier'] })) }); expect(JSON.parse(buildSeed('src/library/data', earlier)).version).toBe(SEED.version + 1);
    expect(JSON.parse(buildSeed('src/library/data', '')).version).toBe(1);
  });
});
