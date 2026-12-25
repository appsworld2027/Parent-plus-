// Validates supabase/candidates/202612231100_copy_admin.sql (with its fixes 1110 and rules 1120) with the Admin page's own list of lines, on a DISPOSABLE in-memory database only.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import client from '../config/public-client.json';
import { createLibrary, parseRelease, refreshRelease, savedRelease } from '../src/library';
import { supabaseDatabase } from './support/supabaseDatabase';

const page = createRequire(import.meta.url)('../public/admin/copy.js');
const seed = JSON.parse(readFileSync('public/admin/copy-seed.json', 'utf8')).lines;
const [founder, coach, unverified] = [1, 2, 3].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const HEAD = 'theme|page.headline|drawing.studio-peach|playful', APP = 'app|today.record-feedback';
let db: PGlite;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const run = async (q: string, a: unknown[] = []) => { try { return { rows: (await db.query<any>(q, a)).rows, error: '', message: '' }; } catch (e: any) { return { rows: [], error: String(e.code), message: String(e.message) }; } };
/** The way the Admin page loads its lines: in parts, because the database refuses more than 2000 at once. */
const sync = async (rows: unknown[]) => { let added = 0; for (const part of page.parts(rows)) { const r = await run('select public.library_copy_sync($1) x', [JSON.stringify(part)]); expect(r.message).toBe(''); added += r.rows[0].x; } return added; };
const list = async () => (await run('select public.library_copy_list() x')).rows[0].x as any[];
const line = async (id: string) => (await list()).find(l => l.id === id);
const save = async (id: string, options: unknown, live: number, seen?: string) => run('select public.library_copy_save($1,$2,$3,$4) x', [id, JSON.stringify(options), live, seen ?? (await line(id)).at]);
const appCopy = async () => { await as(null); const r = (await run('select version, copy from public.library_release order by version desc limit 1')).rows[0]; await as(founder); return r; };

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612231000_content_library', '202612231100_copy_admin', '202612231100_copy_admin', '202612231110_v6_copy_admin_fixes', '202612231120_v6_copy_rules', '202612252600_v6_wording_first_undo', '202612252600_v6_wording_first_undo']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const [u, e, ok] of [[founder, 'f', true], [coach, 'c', true], [unverified, 'u', false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [founder, unverified]);
});

describe('founders change the wording', () => {
  it('nobody but a verified founder admin can read drafts or change anything', async () => {
    for (const who of [coach, unverified, null]) { await as(who);
      for (const q of ['public.library_copy_list()', `public.library_copy_sync('[]')`, `public.library_copy_save('x','["a"]',1,now())`, `public.library_copy_publish('')`, 'public.library_copy_history()', 'public.library_copy_restore(1)']) expect((await run(`select ${q}`)).error, `${who} ${q}`).toBe('42501');
      expect((await run('select * from public.library_copy')).error).toBe('42501');
      expect((await run('select published_by from public.library_release')).error).toBe('42501'); }
    await as(coach); expect((await run('select public.library_admin_check() x')).rows[0].x).toBe(false);
    await as(founder); expect((await run('select public.library_admin_check() x')).rows[0].x).toBe(true);
  });
  it('loads every line of the app once, and again without touching anything', async () => {
    await as(founder);
    expect(await sync(seed)).toBe(seed.length);
    expect(await sync(seed)).toBe(0);
    expect(await list()).toHaveLength(seed.length);
  });
  it('a change stays a draft until Publish, then every app line comes from it', async () => {
    await as(founder);
    expect((await save(HEAD, ['Little strokes, big imagination.', 'Draw. Dream. Repeat.'], 2)).error).toBe('');
    expect((await save(APP, ['Tell parents how it went'], 1)).error).toBe('');
    expect(await appCopy()).toBeUndefined();
    expect((await run(`select public.library_copy_publish('') x`)).rows[0].x).toBe(1);
    const release = parseRelease(await appCopy())!; const themeCopy = { 'drawing.studio-peach': { playful: { 'page.headline': ['shipped'] } } } as any;
    const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing', themeCopy, release });
    expect(lib.themeText('page.headline')).toBe('Draw. Dream. Repeat.'); expect(lib.text('today.record-feedback')).toBe('Tell parents how it went');
    expect(Object.keys(release.copy)).toHaveLength(seed.length);
    expect((await run(`select public.library_copy_publish('')`)).message).toContain('already has this wording');
  });
  it('refuses broken lines and a change based on an old view', async () => {
    await as(founder);
    for (const [bad, why] of [[[''], 'empty'], [['Hello {nme}'], 'placeholder'], [['Hello {name'], 'bracket'], [['x'.repeat(71)], 'Too long'], [['a\nb'], 'line breaks'], [[], 'between 1 and 9'], [[5], 'between 1 and 9']] as const) expect((await save(HEAD, bad, 1)).message, JSON.stringify(bad)).toContain(why);
    const old = (await line(HEAD)).at; await save(HEAD, ['One', 'Two'], 1); expect((await save(HEAD, ['Three'], 1, old)).error).toBe('P0409');
  });
  it('the first publish can be undone: version 0 is the wording that came with the app, and only an admin may go back (QA-DEF-14442)', async () => {
    const came = Object.fromEntries(seed.map((l: any) => [l.id, l.options[0]])); await db.exec('reset role'); await db.exec('begin');
    try {
      await as(founder); const before = await appCopy(); expect(before.version).toBe(1); expect(before.copy).not.toEqual(came);
      expect((await run('select public.library_copy_restore(0) x')).rows[0].x).toBe(2); expect((await appCopy()).copy).toEqual(came);
      expect((await run('select public.library_copy_history() x')).rows[0].x[0].note).toBe('Went back to the wording that came with the app');
      expect((await line(HEAD)).options, 'what a founder wrote stays as a version to choose').toContain('One');
      expect((await run('select public.library_copy_restore(1) x')).rows[0].x, 'and going back is itself undone').toBe(3); expect((await appCopy()).copy).toEqual(before.copy);
    } finally { await db.exec('rollback'); }
    for (const [q, code] of [['-1', '22023'], ['99', '22023'], ['null', '22023']]) { await as(founder); expect((await run(`select public.library_copy_restore(${q})`)).error, q).toBe(code); }
    for (const who of [null, coach, unverified]) { await as(who); expect((await run('select public.library_copy_restore(0)')).error, String(who)).toBe('42501'); }
  });
  it('going back restores the older wording exactly, as a new version', async () => {
    await as(founder); const first = (await appCopy()).copy;
    expect((await run(`select public.library_copy_publish('') x`)).rows[0].x).toBe(2); expect((await appCopy()).copy[HEAD]).toBe('One');
    expect((await run('select public.library_copy_restore(1) x')).rows[0].x).toBe(3);
    expect((await appCopy()).copy).toEqual(first);
    expect((await run('select public.library_copy_history() x')).rows[0].x.map((h: any) => [h.version, h.changed])).toEqual([[3, 1], [2, 1], [1, seed.length]]);
  });
});

describe('Admin page and phone', () => {
  it('M2: the page allows exactly the lengths the shipped wording is checked against', () => {
    for (const l of seed) { const [kind, slot] = l.id.split('|'); if (kind !== 'app') expect(l.max, l.id).toBe(kind === 'tone' ? 80 : { 'page.headline': 50, 'page.about': 120, 'roadmap.title': 30, 'poster.headline': 44 }[slot as string]); }
  });
  it('the page uses the public client values and the same rules as the database', async () => {
    expect([page.URL_, page.KEY]).toEqual([client.supabaseUrl, client.supabasePublishableKey]);
    await db.exec('reset role'); const l = { max: 20, vars: ['name'] };
    // A line that names an account keeps the address (QA-DEF-14974).
    for (const [t, ok] of [['This changes the password of {email} only.', true], ['This changes your password.', false]] as const) expect(!page.problem(t, { vars: ['email'], max: 60 }), t).toBe(ok);
    for (const t of ['Fine', 'Hi {name}', '', ' a', 'Hi {x}', 'Hi {name', 'a}b', 'x'.repeat(21), 'a\tb', '{}', '{name}', '{name} !', '\u200b', '\u00a0', '\u3164', '👋', '4', 'नमस्ते {name}']) expect(!!page.problem(t, l), JSON.stringify(t)).toBe((await db.query<any>('select coach_private.library_text_problem($1,$2,20) x', [t, ['name']])).rows[0].x !== null);
    expect(page.hint('The best art class')).toBeTruthy(); expect(seed.flatMap((x: any) => x.options.map((o: string) => page.problem(o, x))).filter(Boolean)).toEqual([]);
  });
  it('the phone downloads only newer wording and keeps the last good one when anything fails', async () => {
    let saved: string | null = null, reads = 0; const store = { get: async () => saved, set: async (v: string) => { saved = v; } };
    const reader = (v: number | null, copy: unknown = { [APP]: 'New words' }) => ({ newestVersion: async () => v, read: async () => { reads++; return { version: v, copy }; } });
    const one = (await refreshRelease(reader(1), store, null))!; expect(one.copy[APP]).toBe('New words'); expect((await savedRelease(store))!.version).toBe(1);
    expect(await refreshRelease(reader(1), store, one)).toBe(one); expect(reads).toBe(1);
    expect(await refreshRelease(reader(2, 'broken'), store, one)).toBe(one);
    expect(await refreshRelease({ newestVersion: async () => { throw new Error('offline'); }, read: async () => null }, store, one)).toBe(one);
    expect((await refreshRelease(reader(2), { get: async () => null, set: async () => { throw new Error('full'); } }, one))!.version).toBe(2);
    saved = '{bad'; expect(await savedRelease(store)).toBeNull();
  });
});
