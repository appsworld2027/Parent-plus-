// The admin Courses page loads the drafts itself: public/admin/course-seed.json, one course a call, through library_course_sync (supabase/candidates/202612233020_v6_course_sync.sql).
// On a DISPOSABLE in-memory database only.
import { readdirSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, PACK_MANIFESTS } from '../../src/curriculum';
import { seedRow } from '../../scripts/build-course-seed.mjs';
import { COURSE_FILES } from '../support/courses';
import { supabaseDatabase } from '../support/supabaseDatabase';

const [founder, coach, unverified] = [1, 2, 3].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const file = (f: string) => readFileSync(f, 'utf8'), TEXT = file('public/admin/course-seed.json');
const SEED = JSON.parse(TEXT) as { held: { id: string; label: string }[]; courses: any[] };
const HELD = ALL_PACK_CODES.filter(c => PACK_MANIFESTS[c].held);
let db: PGlite;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const owner = () => db.exec('reset role; reset request.jwt.claim.sub;');
const sync = async (row: unknown) => { try { return { n: (await db.query<any>('select public.library_course_sync($1) n', [JSON.stringify(row)])).rows[0].n as number, error: '', message: '' }; } catch (e: any) { return { n: -1, error: String(e.code), message: String(e.message) }; } };
const all = async (q: string) => { await owner(); return (await db.query<any>(q)).rows; };
const drafts = () => all(`select course_id, list, item_id, body, shipped, sort, removed from public.library_course_item order by 1, 2, 3`);
const of = (id: string) => structuredClone(SEED.courses.find(c => c.id === id));

beforeAll(async () => {
  db = await supabaseDatabase(); await owner();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612231000_content_library', '202612231100_copy_admin', '202612233000_v6_course_library', '202612233020_v6_course_sync', '202612233030_v6_course_sync_stricter', '202612233030_v6_course_sync_stricter']) await db.exec(file(`supabase/candidates/${f}.sql`));
  for (const [u, e, ok] of [[founder, 'f', true], [coach, 'c', true], [unverified, 'u', false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [founder, unverified]);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('the file of the Courses page', () => {
  it('holds every course and coach type once, as the load files do (run node scripts/build-course-seed.mjs)', () => {
    const files = readdirSync('supabase/course-seed').sort(), held = HELD.map(c => `course-${c}.sql`);
    expect(SEED.courses.map(c => `${c.id.replace(':', '-')}.sql`).sort()).toEqual(files.filter(f => !held.includes(f)));
    for (const c of SEED.courses) expect(seedRow(file(`supabase/course-seed/${c.id.replace(':', '-')}.sql`)), c.id).toEqual(c);
  });
  it('anyone can open it, so a held course is named in it and nothing more', async () => {
    expect(HELD).toContain('swimming'); expect(SEED.held).toEqual(HELD.map(c => ({ id: `course:${c}`, label: PACK_MANIFESTS[c].label })));
    for (const c of HELD) { const pack = await COURSE_FILES[c]!(); for (const x of [...pack.sessionTemplates, ...pack.activities]) expect(TEXT.includes(x.objective), `${c}: ${x.title}`).toBe(false); }
  });
});

describe('library_course_sync', () => {
  it('refuses a visitor, a coach and an admin whose e-mail is not confirmed, and nothing is loaded', async () => {
    for (const u of [null, coach, unverified]) { await as(u); expect((await sync(of('course:chess'))).error, String(u)).toBe('42501'); }
    expect(await all('select id from public.library_course')).toEqual([]);
  });
  it('an admin loads every course as a draft; nothing is published; the second time changes nothing', async () => {
    await as(founder); for (const c of SEED.courses) { const r = await sync(c); expect(r.message, c.id).toBe(''); expect(r.n, c.id).toBeGreaterThan(0); }
    const first = await drafts(); await as(founder); for (const c of SEED.courses) expect((await sync(c)).n, c.id).toBe(0);
    expect(await drafts()).toEqual(first); expect(await all('select * from public.library_course_release')).toEqual([]); expect(await all('select id from public.library_course')).toHaveLength(SEED.courses.length);
  });
  it('an edited draft stays, and the rest of a newer course arrives', async () => {
    const row = of('course:chess'), [mine, theirs] = row.items.filter((i: any) => i.list === 'activities').map((i: any) => i.body);
    await owner(); await db.query(`update public.library_course_item set body = jsonb_set(body, '{title}', '"My own title"') where course_id = 'course:chess' and item_id = $1`, [mine.id]);
    row.version++; for (const i of row.items) if ([mine.id, theirs.id].includes(i.body.id)) i.body.title = 'Newer title';
    await as(founder); expect((await sync(row)).n).toBeGreaterThan(0);
    const title = async (id: string) => (await all(`select body ->> 'title' t from public.library_course_item where course_id = 'course:chess' and item_id = '${id}'`))[0].t;
    expect([await title(mine.id), await title(theirs.id)]).toEqual(['My own title', 'Newer title']);
  });
  it('an older course, older safety rules and changed rules under the same number are refused', async () => {
    const row = of('course:football'); await as(founder);
    expect((await sync({ ...row, rulesVersion: row.rulesVersion - 1 })).message).toContain('older than what is loaded');
    expect((await sync({ ...row, rules: row.rules.slice(1) })).message).toContain('Raise RULES_VERSION');
    expect((await sync(of('course:chess'))).message).toContain('older than what is loaded');
  });
  it('a movement course without safety rules is refused, also as a first load or with a higher number', async () => {
    const row = of('course:football'); await as(founder);
    for (const r of [{ ...row, id: 'course:swimming', rules: [] }, { ...row, rulesVersion: row.rulesVersion + 1, rules: [] }, { ...row, rulesVersion: row.rulesVersion + 1, rules: row.rules.filter((x: any) => x.specialisation !== '') }]) expect((await sync(r)).message).toContain('safety rules');
  });
  it('a movement course cannot be called anything else, on its first load or later, with or without rules (P266)', async () => {
    const physical = ALL_PACK_CODES.filter(c => PACK_MANIFESTS[c].physical); expect(physical.length).toBeGreaterThan(5);
    for (const again of [false, true]) for (const c of physical) {
      await owner(); await db.exec('begin'); try {
        if (!again) await db.query('delete from public.library_course where id = $1', [`course:${c}`]);
        await as(founder); const r = await sync({ ...of('course:chess'), id: `course:${c}`, version: 1, physical: false, rules: [] }); expect(r.message, `${c} ${again}`).toContain('movement course');
      } finally { await db.exec('rollback'); }
    }
    for (const c of ALL_PACK_CODES.filter(c => !PACK_MANIFESTS[c].physical)) { await as(founder); expect((await sync({ ...of('course:chess'), id: `course:${c}`, version: 0 })).message, c).not.toContain('movement course'); }
  });
  it('a number far ahead is refused: it would shut out every later real course', async () => {
    const row = of('course:football'); await as(founder);
    for (const bad of [{ version: row.version + 101 }, { rulesVersion: row.rulesVersion + 101 }, { version: 2_000_000_000 }, { version: 0 }, { rulesVersion: -1 }, { version: 2.5 }]) expect(await sync({ ...row, ...bad }), JSON.stringify(bad)).toMatchObject({ error: '22023', message: 'course:football: the number of this course or of its safety rules cannot be right' });
    await owner(); await db.exec('begin'); await db.exec(`delete from public.library_course where id = 'course:maths'`); await as(founder); expect((await sync({ ...of('course:maths'), version: 101 })).message).toContain('cannot be right'); await db.exec('rollback');
  });
  it('a safety rule that cannot be searched for, and anything twice, is refused in words', async () => {
    const row = of('course:football'), more = { ...row, version: row.version + 1, rulesVersion: row.rulesVersion + 1 }; await as(founder);
    for (const key of ['pattern', 'unless']) expect((await sync({ ...more, rules: [{ ...row.rules[0], [key]: '([' }, ...row.rules.slice(1)] })).message, key).toBe('course:football: a safety rule cannot be read');
    for (const bad of [{ ...more, items: [...row.items, row.items[0]] }, { ...more, rules: [...row.rules, row.rules[0]] }]) expect(await sync(bad)).toMatchObject({ error: '22023', message: 'Not a course file' });
  });
  it('only signed-in people hold the grant', async () => { expect(await all(`select r, has_function_privilege(r, 'public.library_course_sync(jsonb)', 'execute') ok from unnest(array['anon','authenticated']) r order by r`)).toEqual([{ r: 'anon', ok: false }, { r: 'authenticated', ok: true }]); });
  it('anything that is not one course is refused in plain words', async () => {
    await as(founder); for (const bad of [null, [], 'x', {}, [of('course:chess')], { ...of('course:chess'), items: 'x' }, { ...of('course:chess'), label: null }, { ...of('course:chess'), version: 'new' }, { ...of('course:chess'), pad: 'x'.repeat(300_000) }]) { const r = await sync(bad); expect(r.error).toBe('22023'); expect(r.message).toBe('Not a course file'); }
  });
  it('a held course that was loaded by its own file stays held and unpublished', async () => {
    await owner(); await db.exec(file('supabase/course-seed/course-swimming.sql')); await as(founder); for (const c of SEED.courses.filter(c => c.id !== 'course:chess')) await sync(c);
    expect((await all(`select body ->> 'held' h from public.library_course where id = 'course:swimming'`))[0].h).toBe(PACK_MANIFESTS.swimming.held); expect(await all(`select * from public.library_course_release`)).toEqual([]);
  });
});
