// V6-R-71 (V6.5 section 5.1): supabase/candidates/202612254100_v6_page_address.sql on a DISPOSABLE in-memory database. Fictional names only. PAGE_ADDRESS_RED=1 runs it without the file.
// Two coaches at the same moment need real connections: testing/v6/p318/race.mjs.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RESERVED_SLUGS, SLUG_SHAPE, slugError } from '../src/coachpage/pageV2';
import { ALL_PACK_CODES } from '../src/curriculum';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS } from '../src/onboarding/v6Subjects';
import { namesDatabase, owner } from './support/namesDatabase';

const FILE = '202612254100_v6_page_address', RED = process.env.PAGE_ADDRESS_RED === '1', sqlFile = () => readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8');
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let db: PGlite, next = 9000;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const fails = async (f: () => Promise<unknown>) => { await db.exec('savepoint s'); try { await f(); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const WORDS = ['Drawing', 'Fictional classes for young children, taught my way.', '4 to 7', 'Fictional Area', ''];
type Made = { user: string; academy: string };
/** A coach with a saved page that is not published. `call`: what parents call them; `named`: the account's name. */
async function coach({ call = '', named = 'अनन्या राव', subject = 'drawing' as string | null, kids = [] as string[], page = true } = {}): Promise<Made> {
  const user = id(next++), academy = id(next++); await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [user, `c${next}@example.test`]);
  await db.query('insert into public.profiles(id,display_name) values ($1,$2) on conflict (id) do update set display_name = excluded.display_name', [user, named]);
  await db.query('insert into public.academies(id,owner_id,name) values ($1,$2,$3)', [academy, user, 'Fictional House']);
  await db.exec(`set session_replication_role = replica`); await db.query('insert into public.coach_profile(user_id,expertise,call_name,confirmed_at) values ($1,$2,$3,now())', [user, subject ? [subject] : [], call || null]); await db.exec(`set session_replication_role = origin`);
  for (const k of kids) await child(academy, k);
  if (page) { await as(user); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', WORDS); } return { user, academy };
}
const child = async (academy: string, name: string, gone = false) => { await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name,archived_at) values ($1,$2,$3,${gone ? 'now()' : 'null'})`, [id(next++), academy, name]); };
const publish = async (c: Made) => { await as(c.user); return one('select public.publish_coach_page()'); };
const off = async (c: Made) => { await as(c.user); await db.query('select public.unpublish_coach_page()'); };
const typed = async (c: Made, slug: string) => { await as(c.user); return one('select public.save_coach_page_v2($1::jsonb)', [JSON.stringify({ slug })]); };
/** Publishes and gives the public address. */
const address = async (c: Made): Promise<string> => { const p = await publish(c); expect(p.published, JSON.stringify(p.field_errors)).not.toBe(false); expect(p.v2.slug).toBe(p.published.slug ?? p.v2.slug); return (await one('select slug from (select 1) x left join public.coach_page_snapshots s on s.user_id = $1', [c.user])) ?? ''; };
const stored = async (c: Made) => { await db.exec('reset role'); return [await one('select slug from public.coach_pages where user_id = $1', [c.user]), await one('select slug from public.coach_page_snapshots where user_id = $1', [c.user])]; };
/** The address the next publish would give; a publish checks every word of the page as well and takes far longer. */
const free = async (c: Made) => { await db.exec('reset role'); return one<string | null>('select coach_private.free_page_slug($1)', [c.user]); };
/** What a visitor gets from every door that takes an address. */
async function doors(ref: string) {
  await as(null); const r = { page: await one('select public.public_coach_page_v2($1)', [ref]), extra: await one('select public.v6_page_extra($1)', [ref]), answers: await one('select public.get_shared_coach_faq_by_ref($1)', [ref]), classes: await one('select public.get_page_batches_by_ref($1)', [ref]),
    enquiry: await one("select public.submit_page_enquiry($1,'Fictional Priya',6,'9876543210','Hello')", [ref]) };
  await db.query("select public.record_page_event_by_ref($1,'view')", [ref]); await db.exec('reset role'); return { ...r, visits: Number(await one('select coalesce(sum(views),0) from public.coach_page_daily_stats')) };
}
const FUNCTIONS = ['publish_coach_page', 'unpublish_coach_page', 'save_coach_page_v2', 'get_my_coach_page', 'recheck_published_page', 'public_coach_page_v2', 'page_token_for_ref'];
const rights = async () => (await db.query(`select p.oid::regprocedure::text f, p.proacl::text a, p.prosecdef d, p.proconfig::text c from pg_proc p where p.proname = any($1) order by 1`, [FUNCTIONS])).rows;
let before: unknown[], early: Made, held: Made;

beforeAll(async () => {
  ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612232010_v6_publish_leaves_old_text_out', '202612232140_v6_enquiry_limits', '202612252400_v6_old_text_answers_nobody', '202612252800_v6_page_called']));
  // Before the file: a coach with a typed, public address, who then typed another; a second coach has the first one in the draft.
  early = await coach({ call: 'Zubin' }); await typed(early, 'studio-lotus'); await publish(early); await typed(early, 'studio-lotus-two');
  held = await coach({ call: 'Yamini' }); await db.exec('reset role'); await db.query("update public.coach_pages set slug = 'studio-lotus' where user_id = $1", [held.user]);
  before = await rights(); if (!RED) { await db.exec(sqlFile()); await db.exec(sqlFile()); } // twice: re-runnable
}, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role; reset request.jwt.claim.sub'); });

describe('the address a page gets at its first publish', () => {
  it('is the first name and the subject, and is the one in the draft, in public and in what the coach reads', async () => {
    const c = await coach({ call: 'Ananya' }); expect(await address(c)).toBe('ananya-drawing'); expect(await stored(c)).toEqual(['ananya-drawing', 'ananya-drawing']);
    await as(c.user); expect((await one('select public.get_my_coach_page()'))).toMatchObject({ status: 'shared', unpublished_changes: false, v2: { slug: 'ananya-drawing' } });
    expect(await doors('ananya-drawing')).toMatchObject({ page: { slug: 'ananya-drawing', activity: 'Drawing' }, extra: { name: 'Ananya' }, answers: {}, enquiry: true, visits: 1 });
  });
  it('is numbered for the next coach of that name and subject', async () => {
    const got: string[] = []; for (let i = 0; i < 4; i++) got.push(await address(await coach({ call: 'Ananya' }))); expect(got).toEqual(['ananya-drawing', 'ananya-drawing-2', 'ananya-drawing-3', 'ananya-drawing-4']);
  });
  it.each([['Rohan Sir', 'rohan'], ['Coach Rohan', 'rohan'], ['Dr. Meera', 'meera'], ["Ma'am Kavita", 'kavita'], ['Zoë', 'zoe'], ["D'Souza", 'dsouza'], ['Mary-Jane', 'maryjane'], ['ANANYA RAO', 'ananya'], ['S. Anand', 'anand'], ['Maximilianalexandertheodor', 'maximilianalexandert']])('%s is told as %s', async (call, name) => { expect(await free(await coach({ call, page: false }))).toBe(`${name}-drawing`); });
  it('takes the account’s first name when the box was left empty, as the page does', async () => { expect(await address(await coach({ named: 'Farhan Qureshi' }))).toBe('farhan-drawing'); });
  it.each(['अनन्या', 'அனன்யா', 'عائشہ', '王小明', 'Аnanya' /* its first letter is Cyrillic */, 'Coach', 'S.', '7', '', 'Insta', 'Ig'])('"%s" gives no name: subject and four letters that form no word', async call => {
    const c = await coach({ call, page: false }), got = await free(c); expect(got).toMatch(/^coach-drawing-[bcdfghjkmnpqrstvwxz]{4}$/); expect(got).not.toMatch(/insta|\big\b/);
    expect(new Set([got, await free(c), await free(c)]).size, 'left to chance').toBeGreaterThan(1);
  });
  it('names the subject by the fixed list only: anything else is "classes"', async () => {
    const said: Record<string, string> = { martial_arts: 'rohan-martial-arts', spoken_english: 'rohan-spoken-english', general: 'rohan-classes', kabir_rao: 'rohan-classes-2', damn: 'rohan-classes-3' };
    for (const [subject, want] of Object.entries(said)) expect(await address(await coach({ call: 'Rohan', subject })), subject).toBe(want);
    expect(await address(await coach({ call: 'Tanvi', subject: null }))).toBe('tanvi-classes');
  });
  it('knows every subject of the app', async () => {
    for (const code of new Set([...ALL_PACK_CODES, ...V6_MAIN_SUBJECTS, ...V6_OTHER_SUBJECTS.map(s => s.code)])) if (code !== 'general') expect(await free(await coach({ call: 'Rohan', subject: code, page: false })), code).toBe(`rohan-${code.replace(/_/g, '-')}`);
  });
  it('goes on with letters when ninety-nine are taken', async () => {
    await db.exec(`insert into coach_private.page_addresses(address_hash) select pg_catalog.sha256(convert_to('ananya-drawing' || case when n = 1 then '' else '-' || n end, 'UTF8')) from generate_series(1, 98) n`);
    expect(await address(await coach({ call: 'Ananya' }))).toBe('ananya-drawing-99'); expect(await address(await coach({ call: 'Ananya' }))).toMatch(/^coach-drawing-[b-z]{4}$/);
  });
  it('is no reserved word, has the right shape and passes the app’s own check', async () => {
    for (const call of ['Ananya', 'Admin', 'Api', 'Parent', 'अनन्या', 'Will', 'Best']) { const got = (await free(await coach({ call, kids: ['Riya Shah', 'Kabir Das'], page: false })))!; expect(got, call).toMatch(SLUG_SHAPE); expect(RESERVED_SLUGS).not.toContain(got); expect(slugError(got, ['Riya Shah', 'Kabir Das']), got).toBeNull(); }
  });
});

describe('a child is never named', () => {
  it.each([['of the coach’s first name', 'Ananya'], ['with it as a last name', 'Riya Ananya'], ['in capitals and accents', 'ANÁNYA']])('a child %s: the address has no name', async (_, kid) => { const got = await address(await coach({ call: 'Ananya', named: 'Ananya Rao', kids: [kid] })); expect(got).toMatch(/^coach-drawing-/); });
  it('known limit: the page’s own rule for addresses compares letters of one script, so a child written अनन्या does not change the address of a coach called Ananya', async () => { expect(await address(await coach({ call: 'Ananya', kids: ['अनन्या'] }))).toBe('ananya-drawing'); expect(slugError('ananya-drawing', ['अनन्या'])).toBeNull(); });
  it('nor one who has left', async () => { const c = await coach({ call: 'Ananya' }); await child(c.academy, 'Ananya Rao', true); expect(await address(c)).toMatch(/^coach-drawing-/); });
  it('nor by the subject: a child called Chess, or Art', async () => {
    for (const [subject, kid] of [['chess', 'Chess'], ['martial_arts', 'Art']]) expect(await free(await coach({ call: 'Rohan', subject, kids: [kid], page: false })), kid).toMatch(/^coach-[b-z]{8}$/);
  });
  it('no address can be found: the page is published all the same, with its token link', async () => {
    const c = await coach({ call: 'Rohan', kids: ['Coach', 'Rohan'] }), p = await publish(c); expect(p).toMatchObject({ status: 'shared', published: true }); expect(await stored(c)).toEqual([null, null]); expect((await doors(p.token)).page.activity).toBe('Drawing');
  });
  it('a child who joins later with the coach’s name closes the address at once; the next publish gives another; the old one opens nothing (ruling B)', async () => {
    const c = await coach({ call: 'Ananya' }); await address(c); await child(c.academy, 'Ananya Rao'); expect((await doors('ananya-drawing')).page).toBeNull();
    const now = await address(c); expect(now).toMatch(/^coach-drawing-/); expect((await stored(c))[0]).toBe(now); expect((await doors('ananya-drawing')).page).toBeNull(); expect((await doors(now)).page.slug).toBe(now);
    await as(c.user); expect((await one('select public.get_my_coach_page()')).removed).toEqual([]);
  });
});

describe('the address stays', () => {
  it('closed to everybody while the page is off, as an address that never was; the same one opens again', async () => {
    const c = await coach({ call: 'Ananya' }); await address(c); await as(c.user); const token = (await one('select public.get_my_coach_page()')).token as string; const never = await doors('no-such-page');
    expect(never).toEqual({ page: null, extra: null, answers: null, classes: [], enquiry: false, visits: 0 });
    await off(c); expect(await stored(c)).toEqual(['ananya-drawing', undefined]); for (const ref of ['ananya-drawing', 'ANANYA-drawing', token]) expect(await doors(ref), ref).toEqual(never);
    expect(await address(c)).toBe('ananya-drawing'); expect((await doors('ananya-drawing')).page.activity).toBe('Drawing'); expect((await doors(token)).page, 'the old token link has ended').toBeNull();
  });
  it('nobody gets it while the page is off', async () => { const c = await coach({ call: 'Ananya' }); await address(c); await off(c); expect(await address(await coach({ call: 'Ananya' }))).toBe('ananya-drawing-2'); });
  it('publishing again, or under another name or subject, changes nothing', async () => {
    const c = await coach({ call: 'Ananya' }); await address(c); await db.exec('reset role'); await db.query(`update public.coach_profile set call_name = 'Kavita', expertise = '{chess}' where user_id = $1`, [c.user]);
    expect(await address(c)).toBe('ananya-drawing'); await off(c); expect(await address(c)).toBe('ananya-drawing');
  });
  it('one the coach typed is kept, before and after the file', async () => { expect((await doors('studio-lotus')).page.slug).toBe('studio-lotus'); expect(await address(early)).toBe('studio-lotus-two'); const c = await coach({ call: 'Ananya' }); await typed(c, 'little-artists'); expect(await address(c)).toBe('little-artists'); });
  it('a page that is live without one keeps its token link and gets one at the next publish', async () => {
    const token = await one<string>('select token from public.coach_pages where user_id = $1', [owner]); expect(token).toHaveLength(64); expect((await stored({ user: owner, academy: '' }))).toEqual([null, null]);
    const p = await publish({ user: owner, academy: '' }); expect(p.token).toBe(token); const got = (await stored({ user: owner, academy: '' }))[1]; expect(got).toBe('fictional-classes');
    expect((await doors(token)).page.slug).toBe(got); expect((await doors(got)).page.slug).toBe(got);
  });
  it('a typed one that names a child is replaced, not published', async () => { const c = await coach({ call: 'Ananya', kids: ['Kabir'] }); await typed(c, 'kabir-club'); expect(await address(c)).toBe('ananya-drawing'); });
  it('a refused publish gives no address', async () => {
    const c = await coach({ call: 'Ananya' }); await db.exec("reset role; set session_replication_role = replica"); await db.query(`update public.coach_pages set about = 'Learn from the best teacher in town, every week.' where user_id = $1`, [c.user]); await db.exec('set session_replication_role = origin');
    expect((await publish(c)).published).toBe(false); expect(await stored(c)).toEqual([null, undefined]); expect(await one('select count(*)::int from coach_private.page_addresses where user_id = $1', [c.user])).toBe(0);
  });
});

describe('an address once public never opens a stranger’s page', () => {
  const gone = async (c: Made) => { await db.exec('reset role; set session_replication_role = origin'); await db.query('delete from public.academies where id = $1', [c.academy]); await db.query('delete from auth.users where id = $1', [c.user]); };
  it('not after the account is deleted; only a hash is left', async () => {
    const c = await coach({ call: 'Ananya' }); await address(c); await gone(c); expect(await address(await coach({ call: 'Ananya' }))).toBe('ananya-drawing-2'); expect((await doors('ananya-drawing')).page).toBeNull();
    const left = (await db.query(`select user_id, address_hash = pg_catalog.sha256('ananya-drawing'::bytea) same from coach_private.page_addresses a where a.user_id is null`)).rows; expect(left).toEqual([{ user_id: null, same: true }]);
    expect((await db.query(`select column_name c from information_schema.columns where table_schema = 'coach_private' and table_name = 'page_addresses' order by 1`)).rows.map((r: any) => r.c)).toEqual(['address_hash', 'given_at', 'user_id']);
  });
  it('not after the coach took another, and another coach who types it is told that it is taken', async () => {
    const c = await coach({ call: 'Ananya' }); await address(c); await typed(c, 'little-artists'); await address(c); const b = await coach({ call: 'Ananya' });
    expect(await fails(() => typed(b, 'ananya-drawing'))).toBe('23505 That link name is taken. Try another.'); expect(await address(b)).toBe('ananya-drawing-2');
    await typed(c, 'ananya-drawing'); expect(await address(c), 'its own coach may take it again').toBe('ananya-drawing');
  });
  it('one public before the file counts too; a draft that has it gets another, without an error', async () => {
    expect((await stored(held))[0]).toBe('studio-lotus'); expect(await address(held)).toBe('yamini-drawing'); expect((await doors('studio-lotus')).page.slug).toBe('studio-lotus');
    await typed(early, 'studio-lotus'); expect(await address(early)).toBe('studio-lotus');
  });
  it('a draft of it from before the file does not stop its coach from saving the page', async () => { expect(await fails(() => one('select public.save_coach_page($1,$2,$3,$4,$5)', WORDS))).not.toMatch(/^23505/); await as(held.user); expect(await fails(async () => db.query('select public.save_coach_page($1,$2,$3,$4,$5)', WORDS))).toBe(''); });
  it('an address only typed, never public, is not used up', async () => { const c = await coach({ call: 'Kavita' }); await typed(c, 'ananya-drawing'); await typed(c, 'little-artists'); expect(await address(await coach({ call: 'Ananya' }))).toBe('ananya-drawing'); });
});

describe('the file', () => {
  it('nobody but the owner of the database reaches the new things', async () => {
    const c = await coach({ call: 'Ananya' });
    for (const who of [null, c.user]) { await as(who); for (const q of [`select coach_private.free_page_slug('${c.user}')`, `select coach_private.give_page_address('${c.user}')`, 'select * from coach_private.page_addresses', 'delete from coach_private.page_addresses']) expect(await fails(() => db.query(q)), q).toMatch(/^42501/); }
    await db.exec('reset role');
    expect((await db.query(`select p.proname f, p.prosecdef d, p.proconfig::text c, p.proacl::text a from pg_proc p where p.pronamespace = 'coach_private'::regnamespace and p.proname in ('free_page_slug','give_page_address','page_address_held','page_address_public','page_address_wanted') order by 1`)).rows)
      .toEqual(['free_page_slug', 'give_page_address', 'page_address_held', 'page_address_public', 'page_address_wanted'].map(f => ({ f, d: true, c: '{"search_path=\\"\\""}', a: '{postgres=X/postgres}' })));
    expect(await one(`select relrowsecurity from pg_class where oid = 'coach_private.page_addresses'::regclass`)).toBe(true);
    expect(await one(`select count(*)::int from unnest(array['anon','authenticated','service_role']) r, unnest(array['select','insert','update','delete']) p where has_table_privilege(r, 'coach_private.page_addresses', p)`)).toBe(0);
    expect(await one(`select provolatile from pg_proc where oid = 'coach_private.free_page_slug(uuid)'::regprocedure`), 'a stable one would not see an address just taken').toBe('v');
  });
  it('changes no right of a function that was there', async () => { await db.exec('reset role'); expect(await rights()).toEqual(before); });
  it('is plain ASCII and stops, changing nothing, on a function it does not know', async () => {
    expect(sqlFile()).toMatch(/^[\x0a\x20-\x7e]*$/); await db.exec(`reset role; create or replace function public.unpublish_coach_page() returns jsonb language sql security definer set search_path = '' as $$ select '{}'::jsonb $$`);
    expect(await fails(() => db.exec(sqlFile()))).toMatch(/unpublish_coach_page/);
  });
  it('the way back in the file works: publishing as before, and addresses already given stay', async () => {
    const c = await coach({ call: 'Ananya' }); await address(c); await db.exec('reset role');
    const back = sqlFile().split('\n').filter(l => l.startsWith('--   > ')).map(l => l.slice(7)).join('\n'), old = readFileSync('supabase/candidates/202612232010_v6_publish_leaves_old_text_out.sql', 'utf8'); expect(back).toMatch(/drop function/);
    await db.exec(old.slice(old.indexOf('create or replace function public.publish_coach_page()'), old.indexOf('create or replace function coach_private.page_shared_needs_fields'))); await db.exec(back);
    expect(await address(c)).toBe('ananya-drawing'); expect(await address(await coach({ call: 'Rohan' }))).toBe(''); await db.exec('reset role'); expect(await rights()).toEqual(before);
  });
});
