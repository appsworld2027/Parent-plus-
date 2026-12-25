// A published release holds only the lines whose words are not the app's own, so an app update never brings older words back (supabase/candidates/202612253100_v6_wording_release_changed_only.sql).
// Releases published before, full copies of every line, keep working. On a DISPOSABLE in-memory database only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { parseRelease, refreshRelease } from '../src/library';
import { live } from '../src/library/copy';
import { supabaseDatabase } from './support/supabaseDatabase';

const [founder, coach] = [1, 2].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const A = 'app|fixture.a', B = 'app|fixture.b', C = 'app|fixture.c', IDS = [A, B, C];
const row = (id: string, options: string[]) => ({ id, place: 'Today', label: `Line ${id.slice(-1)}`, vars: [], max: 40, sort: 1, options });
let db: PGlite;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const run = async (q: string, a: unknown[] = []) => { await db.exec('savepoint s'); try { const rows = (await db.query<any>(q, a)).rows; await db.exec('release savepoint s'); return { x: rows[0]?.x, error: '', message: '' }; } catch (e: any) { await db.exec('rollback to savepoint s'); return { x: undefined as any, error: String(e.code), message: String(e.message) }; } };
const ok = async (q: string, a: unknown[] = []) => { const r = await run(q, a); expect(r.message).toBe(''); return r.x; };
const appHas = (version: number, words: Record<string, string>) => ok('select public.library_copy_update($1,$2) x', [version, JSON.stringify(Object.entries(words).map(([id, t]) => row(id, [t])))]);
const line = async (id: string) => ((await ok('select public.library_copy_list() x')) as any[]).find(l => l.id === id);
const save = async (id: string, options: string[], at = 1) => ok('select public.library_copy_save($1,$2,$3,$4) x', [id, JSON.stringify(options), at, (await line(id)).at]);
const publish = () => ok(`select public.library_copy_publish('') x`), back = (v: number) => ok('select public.library_copy_restore($1) x', [v]);
const newest = async () => (await ok('select copy x from public.library_release order by version desc limit 1')) as Record<string, string>;
const history = async () => ((await ok('select public.library_copy_history() x')) as any[]).map(h => [h.version, h.changed]);
/** What a phone shows: the newest release over the words of the app it runs. */
const phone = async (app: Record<string, string>) => { const r = parseRelease({ version: 1, copy: await newest() }); expect(r).not.toBeNull(); return Object.fromEntries(Object.keys(app).map(id => [id, live(r, id, app[id])])); };
const APP1 = { [A]: 'One', [B]: 'Two', [C]: 'Three' }, APP2 = { [A]: 'One', [B]: 'Two, better', [C]: 'Three, better' };
/** A release as it was published before this file: every line, whether changed or not. */
const oldRelease = async (version: number, copy: Record<string, string>) => { await db.exec('reset role'); await db.query('insert into public.library_release(version, copy) values ($1,$2)', [version, JSON.stringify(copy)]); await as(founder); };

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612231000_content_library', '202612231100_copy_admin', '202612231110_v6_copy_admin_fixes', '202612231120_v6_copy_rules', '202612252600_v6_wording_first_undo', '202612253000_v6_wording_from_newer_app', '202612253100_v6_wording_release_changed_only', '202612253100_v6_wording_release_changed_only']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const [u, e] of [[founder, 'f'], [coach, 'c']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1)', [founder]);
}, 120_000);
beforeEach(async () => { await db.exec('rollback; reset role; begin'); await as(founder); await appHas(1, APP1); });
afterAll(async () => { await db?.close(); });

describe('a release holds only what founders changed', () => {
  it('one changed line is one line; an app update then shows its better words by itself, and the founder’s line stays', async () => {
    await save(A, ['Mine']); expect(await publish()).toBe(1); expect(await newest()).toEqual({ [A]: 'Mine' });
    expect(await phone(APP2)).toEqual({ [A]: 'Mine', [B]: 'Two, better', [C]: 'Three, better' });
    await appHas(2, APP2); for (const id of [B, C]) { const l = await line(id); expect(l.inApp, 'nothing waits for Publish').toBe(l.options[l.live - 1]); }
    expect((await run(`select public.library_copy_publish('') x`)).message).toContain('already has this wording');
  });
  it('another version of the app’s own, chosen by a founder, counts as changed', async () => { await ok('select public.library_copy_update(2,$1) x', [JSON.stringify([row(A, ['One', 'Uno'])])]); await save(A, ['One', 'Uno'], 2); await publish(); expect(await newest()).toEqual({ [A]: 'Uno' }); });
  it('taking the last change back publishes an empty release, and the phone shows the app’s own words', async () => {
    await save(A, ['Mine']); await publish(); await save(A, ['Mine', 'One'], 2); expect(await publish()).toBe(2); expect(await newest()).toEqual({}); expect(await phone(APP1)).toEqual(APP1);
    const seen = await refreshRelease({ newestVersion: async () => 2, read: async () => ({ version: 2, copy: await newest() }) }, { get: async () => null, set: async () => {} }, { version: 1, copy: { [A]: 'Mine' } }); expect(seen).toMatchObject({ version: 2 }); expect(Object.keys(seen!.copy)).toEqual([]);
  });
  it('nothing changed: nothing to publish', async () => { expect(await run(`select public.library_copy_publish('') x`)).toMatchObject({ error: '22023', message: 'The app already has this wording' }); });
});

describe('going back', () => {
  it('to an earlier version, also for lines that were not in it; and to the app’s own wording', async () => {
    await save(A, ['Mine']); await publish(); await save(A, ['Mine', 'Mine too'], 2); await save(B, ['Two of mine']); await publish(); expect(await history()).toEqual([[2, 2], [1, 1]]);
    expect(await back(1)).toBe(3); expect(await newest()).toEqual({ [A]: 'Mine' }); expect(await line(B)).toMatchObject({ options: ['Two of mine', 'Two'], live: 2 });
    expect(await back(0)).toBe(4); expect(await newest()).toEqual({}); expect(await back(2)).toBe(5); expect(await newest()).toEqual({ [A]: 'Mine too', [B]: 'Two of mine' });
    expect((await run('select public.library_copy_restore(99) x')).message).toBe('That version does not exist');
  });
  it('to an earlier version after an app update: lines founders left alone show the app’s newest words', async () => {
    await save(A, ['Mine']); await publish(); await save(B, ['Two of mine']); await publish(); await appHas(2, APP2); await back(1); expect(await newest()).toEqual({ [A]: 'Mine' }); expect(await phone(APP2)).toEqual({ ...APP2, [A]: 'Mine' });
  });
  it('a line with nine versions of the founder’s own: nothing is dropped, it asks to remove one first, and nothing is published (P266)', async () => {
    const nine = Array.from({ length: 9 }, (_, i) => `Mine ${i + 1}`); await save(A, nine, 3); await save(B, ['Two of mine']); await publish();
    const r = await run('select public.library_copy_restore(0) x'); expect(r.error).toBe('22023'); expect(r.message).toBe('Remove a version first: “Mine 3” (Today, Line a) already has nine'); expect((await line(A)).options).toEqual(nine); expect((await line(B)).options).toEqual(['Two of mine']); expect(await history()).toHaveLength(1);
    await save(A, nine.slice(0, 8), 3); await back(0); expect((await line(A)).options).toEqual([...nine.slice(0, 8), 'One']);
  });
});

describe('a founder’s sentence that the app took over (P266)', () => {
  const adopted = { ...APP1, [A]: 'Mine' }, moved = { ...APP1, [A]: 'App changed it' };
  it('stays in every later release, so a later change of the app does not reach phones over it', async () => {
    await save(A, ['Mine']); await publish(); await appHas(2, adopted); await save(B, ['Two of mine']); await publish(); expect(await newest()).toEqual({ [A]: 'Mine', [B]: 'Two of mine' });
    await appHas(3, moved); expect((await phone(moved))[A]).toBe('Mine'); expect(await line(A)).toMatchObject({ options: ['Mine'], live: 1, inApp: 'Mine' });
  });
  it('going back to a version that holds it makes it the founder’s again; to the app’s own wording or a version without it, the app’s', async () => {
    await save(B, ['Two of mine']); await publish(); await save(A, ['Mine']); await publish(); await save(A, ['Mine', 'Other'], 2); await publish(); await appHas(2, adopted);
    await back(2); expect(await newest()).toEqual({ [A]: 'Mine', [B]: 'Two of mine' }); await appHas(3, moved); expect((await line(A)).options[(await line(A)).live - 1]).toBe('Mine');
    await back(1); expect(await newest()).toEqual({ [B]: 'Two of mine' }); await appHas(4, { ...APP1, [A]: 'App again' }); expect((await phone({ ...APP1, [A]: 'App again' }))[A]).toBe('App again'); expect((await line(A)).inApp).toBe('App again');
  });
  it('back to the app’s own wording works while both say the same, and holds when the app changes the line (P266)', async () => {
    await save(A, ['Mine']); await publish(); await appHas(2, adopted); expect(await back(0)).toBe(2); expect(await newest()).toEqual({}); await appHas(3, moved); expect((await phone(moved))[A]).toBe('App changed it');
  });
  it('a sentence that was not published yet when the app took it over can be published, also as the first release (P266)', async () => {
    await save(A, ['Mine']); await appHas(2, adopted); expect(await publish()).toBe(1); expect(await newest()).toEqual({ [A]: 'Mine' }); await appHas(3, moved); expect((await phone(moved))[A]).toBe('Mine');
    expect((await run(`select public.library_copy_publish('') x`)).message, 'and only once').toBe('The app already has this wording');
  });
  it('the app’s own wording clears the mark, also where the words are the same', async () => {
    await save(A, ['Mine']); await save(B, ['Two of mine']); await publish(); await appHas(2, adopted); await back(0); expect(await newest()).toEqual({}); await appHas(3, moved); expect(await line(A)).toMatchObject({ options: ['App changed it'], live: 1 });
  });
});

describe('releases published before, with every line', () => {
  it('still show as they are; the next Publish holds only what differs', async () => {
    await save(A, ['Mine']); await oldRelease(1, { ...APP1, [A]: 'Mine' }); expect(await phone(APP1)).toEqual({ ...APP1, [A]: 'Mine' }); await appHas(2, APP2);
    expect((await line(B)).inApp, 'the page says that phones still have the earlier words').toBe('Two'); expect(await publish()).toBe(2); expect(await newest()).toEqual({ [A]: 'Mine' }); expect(await phone(APP2)).toEqual({ ...APP2, [A]: 'Mine' });
  });
  it('without an app update there is nothing to publish that anyone would see, and it says so', async () => { await oldRelease(1, APP1); expect((await run(`select public.library_copy_publish('') x`)).message).toBe('The app already has this wording'); });
  it('can be gone back to: every line reads as it did', async () => {
    await oldRelease(1, { [A]: 'Mine', [B]: 'Two', [C]: 'Three' }); await save(A, ['Mine', 'New idea'], 2); await publish(); expect(await history()).toEqual([[2, 1], [1, 1]]); await back(1); expect(await phone(APP1)).toEqual({ ...APP1, [A]: 'Mine' }); expect(await newest()).toEqual({ [A]: 'Mine' });
  });
  it('a line the app got later is not in it: the app’s own words show', async () => { await oldRelease(1, { [A]: 'Mine', [B]: 'Two' }); await save(C, ['Three of mine']); await publish(); await back(1); expect((await phone(APP1))[C]).toBe('Three'); });
});

it('only a confirmed admin publishes, goes back or reads the history; the helper is closed', async () => {
  for (const who of [null, coach]) { await as(who); for (const q of [`public.library_copy_publish('')`, 'public.library_copy_restore(0)', 'public.library_copy_history()', 'coach_private.library_copy_snapshot()']) expect((await run(`select ${q} x`)).error, `${who} ${q}`).toBe('42501'); }
  await as(founder); expect((await run('select coach_private.library_copy_snapshot() x')).error).toBe('42501'); expect(IDS).toHaveLength(3);
});
