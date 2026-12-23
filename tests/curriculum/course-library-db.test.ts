// Validates supabase/candidates/202612233000_v6_course_library.sql and 202612233010_v6_course_codes.sql, with the real load files, on a DISPOSABLE in-memory database only. Not applied to any hosted project.
import { readdirSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseErrors, loadPack, PACK_MANIFESTS, type ExpertisePack, type PackCode } from '../../src/curriculum';
import { PICTURES } from '../../src/library';
import { coachRow, courseRow, fileOf, pattern, readEntries, sqlOf } from '../../scripts/build-course-seed.mjs';
import { DANGERS } from '../../src/curriculum/danger';
import * as safety from '../../src/curriculum/packs/safety';
import { supabaseDatabase } from '../support/supabaseDatabase';

const [founder, coach, unverified] = [1, 2, 3].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const { SAFETY_RULES, SATISFIES } = safety, COMPANIONS = (safety as { COMPANION_KIT?: Record<string, string[]> }).COMPANION_KIT; // kit that never stands alone: comes with the sport courses
const file = (f: string) => readFileSync(f, 'utf8'), SEED = 'supabase/course-seed';
const HOSTILE = JSON.parse(file('tests/curriculum/hostile-lines.json')) as [PackCode, string, boolean][];
let db: PGlite;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const owner = () => db.exec('reset role; reset request.jwt.claim.sub;');
const run = async (q: string, a: unknown[] = []) => { try { return { rows: (await db.query<any>(q, a)).rows, error: '', message: '' }; } catch (e: any) { return { rows: [] as any[], error: String(e.code), message: String(e.message) }; } };
const one = async (q: string, a: unknown[] = []) => { const r = await run(q, a); if (r.error) throw new Error(r.message); return Object.values(r.rows[0] ?? {})[0] as any; };
const publish = (id: string) => run('select coach_private.library_course_publish($1, $2, null) v', [id, 'test']);
const load = async (row: object) => { await owner(); return one(sqlOf(row).split('\n').slice(1).join('\n').replace(/;\s*$/, '')); };
const course = (pack: ExpertisePack) => courseRow(pack, SAFETY_RULES, SATISFIES, DANGERS, COMPANIONS);
/** Runs in a transaction that is thrown away. */
const aside = async (f: () => Promise<void>) => { await owner(); await db.exec('begin'); try { await f(); } finally { await db.exec('rollback'); await owner(); } };

beforeAll(async () => {
  db = await supabaseDatabase(); await owner();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612131800_coach_persona', '202612141820_session_plans', '202612141870_pack_codes_skating_martial_arts', '202612160109_coach_persona_language', '202612160700_coach_persona_teaching_fields', '202612181000_coach_persona_profile_saved',
    '202612231000_content_library', '202612231100_copy_admin', '202612233000_v6_course_library', '202612233000_v6_course_library', '202612233010_v6_course_codes', '202612233010_v6_course_codes']) await db.exec(file(`supabase/candidates/${f}.sql`));
  for (const [u, e, ok] of [[founder, 'f', true], [coach, 'c', true], [unverified, 'u', false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [founder, unverified]);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('the load', () => {
  const files = readdirSync(SEED).sort();
  it('has one plain file per ready course, and each file matches the course in the app (run node scripts/build-course-seed.mjs)', async () => {
    expect(files.filter(f => f.startsWith('course-'))).toEqual([...ALL_PACK_CODES].map(c => `course-${c}.sql`).sort());
    for (const c of ALL_PACK_CODES) { const text = file(`${SEED}/course-${c}.sql`); expect(text, `${c} is out of date`).toBe(sqlOf(course(await loadPack(c)))); expect(text, c).toMatch(/^[\x0a\x20-\x7e]*$/); }
  });
  it('has one file per coach type, matching the app’s', () => {
    const rows = readEntries().map(coachRow); expect(files.filter(f => f.startsWith('coach-'))).toEqual(rows.map(fileOf).sort()); for (const r of rows) expect(file(`${SEED}/${fileOf(r)}`), r.id).toBe(sqlOf(r));
  });
  it('fills the drafts, and the second time changes nothing', async () => {
    await owner();
    for (const again of [false, true]) for (const f of files) { const n = (await db.exec(file(`${SEED}/${f}`)))[0].rows[0].changed as number; if (again) expect(n, f).toBe(0); else expect(n, f).toBeGreaterThan(0); }
  });
  it('every course passes the database checks and is published exactly as the app ships it', async () => {
    await owner();
    for (const c of ALL_PACK_CODES) {
      expect(await one('select coach_private.library_course_problems($1)', [`course:${c}`]), c).toEqual([]);
      const pack = await loadPack(c); expect((await publish(`course:${c}`)).rows[0]?.v, c).toBe(pack.version);
      expect(await one('select content from public.library_course_release where course_id = $1', [`course:${c}`]), c).toEqual(JSON.parse(JSON.stringify(pack)));
      expect((await publish(`course:${c}`)).rows[0].v, 'the same course again is not a new version').toBeNull();
    }
  });
});

describe('who can do what', () => {
  it('a signed-in coach reads published copies only; a visitor reads nothing; nobody writes', async () => {
    await as(coach);
    expect((await run('select course_id, version, content, published_at from public.library_course_release')).rows).toHaveLength(ALL_PACK_CODES.length);
    for (const q of ['select published_by from public.library_course_release', 'select note from public.library_course_release', `insert into public.library_course_release(course_id,version,content) values ('course:chess',9,'{}')`,
      'delete from public.library_course_release', ...['library_course', 'library_course_item', 'library_course_rule'].map(t => `select * from public.${t}`)]) expect((await run(q)).error, q).toBe('42501');
    await as(null); expect((await run('select version from public.library_course_release')).error).toBe('42501');
  });
  it('only a verified content admin can see drafts, edit, check or publish', async () => {
    for (const who of [coach, unverified, null]) { await as(who);
      for (const q of [`library_course_list()`, `library_course_get('course:chess')`, `library_course_save('course:chess','x','{}',now())`, `library_course_item_save('course:chess','tips','x-1','{"id":"x-1"}',1,null)`, `library_course_item_remove('course:chess','activities','x',now())`,
        `library_course_check('course:chess')`, `library_course_publish('course:chess')`, `library_course_history('course:chess')`]) expect((await run(`select public.${q}`)).error, `${who} ${q}`).toBe('42501');
      for (const q of [`library_course_load('{}')`, `library_course_publish('course:chess','',null)`, `library_course_problems('course:chess')`]) expect((await run(`select coach_private.${q}`)).error, q).toBe('42501'); }
  });
  it('a published copy never changes and its course cannot be deleted', async () => {
    await owner(); expect((await run(`update public.library_course_release set content = '{}' where course_id = 'course:chess'`)).error).toBe('55000');
    expect((await run(`delete from public.library_course where id = 'course:chess'`)).error).toMatch(/^23(503|001)$/);
  });
});

describe('editing', () => {
  const draft = async () => (await one(`select public.library_course_get('course:chess')`)) as { at: string; body: any; items: { list: string; id: string; body: any; at: string; edited: boolean }[] };
  const save = (list: string, body: any, seen: string | null, sort: number | null = null) => run('select public.library_course_item_save($1,$2,$3,$4,$5,$6)', ['course:chess', list, body.id, JSON.stringify(body), sort, seen]);
  it('an edit stays a draft until Publish, then is a new version; an old view is refused with P0409', async () => {
    await as(founder); const item = (await draft()).items.find(i => i.list === 'activities')!;
    expect((await save('activities', { ...item.body, title: 'A new title' }, item.at)).error).toBe('');
    expect((await save('activities', item.body, item.at)).error).toBe('P0409'); expect((await save('activities', item.body, null)).error).toBe('P0409');
    const newest = () => one(`select content #>> '{activities,0,title}' from public.library_course_release where course_id = 'course:chess' order by version desc limit 1`);
    expect(await newest()).not.toBe('A new title');
    const before = PACK_MANIFESTS.chess && (await loadPack('chess')).version; expect(await one(`select public.library_course_publish('course:chess','new title')`)).toBe(before + 1); expect(await newest()).toBe('A new title');
    expect((await run(`select public.library_course_publish('course:chess')`)).message).toContain('already has this course');
    expect((await one(`select public.library_course_history('course:chess')`)).map((h: any) => h.version)).toEqual([before + 1, before]);
  });
  it('a later load keeps what an admin edited, added or removed, and updates the rest', async () => {
    await as(founder); const d = await draft(), [kept, gone, other] = d.items.filter(i => i.list === 'activities');
    expect((await save('tips', { id: 'own-tip', title: 'Our tip', text: 'Written by a founder.' }, null)).error).toBe('');
    expect((await run('select public.library_course_item_remove($1,$2,$3,$4)', ['course:chess', 'activities', gone.id, gone.at])).error).toBe('');
    const pack = structuredClone(await loadPack('chess')) as ExpertisePack; pack.version += 5; for (const a of pack.activities) a.objective += ' Again.';
    expect(await load(course(pack))).toBeGreaterThan(0); await as(founder); const after = await draft(), at = (id: string) => after.items.find(i => i.id === id) as any;
    expect(at(kept.id).body.title).toBe('A new title'); expect(at(kept.id).body.objective).not.toContain('Again'); expect(at(gone.id).removed).toBe(true); expect(at(other.id).body.objective).toContain('Again.'); expect(at('own-tip').edited).toBe(true);
    expect(await one(`select public.library_course_publish('course:chess')`)).toBe(pack.version); expect(await load(course(pack))).toBe(0);
  });
  it('the code, the version, the lessons and the movement mark cannot be changed through the details', async () => {
    await as(founder); const d = await draft();
    for (const k of ['physical', 'version', 'code', 'activities']) expect((await run('select public.library_course_save($1,$2,$3,$4)', ['course:chess', 'Chess', JSON.stringify({ ...d.body, [k]: 1 }), d.at])).error, k).toBe('22023');
    expect((await run('select public.library_course_save($1,$2,$3,$4)', ['course:chess', 'Chess', JSON.stringify(d.body), '2020-01-01'])).error).toBe('P0409');
    expect((await save('nextActions', { id: 'a-1', title: 'a', text: 'b' }, null)).error).toBe('22023');
  });
});

describe('Publish is refused when a check fails, in the database as in the app', () => {
  const cases: [string, 'football' | 'drawing' | 'gymnastics', (p: ExpertisePack) => void][] = [
    ['an activity nobody watches', 'football', p => { p.activities[0].supervised = false; }],
    ['no age', 'football', p => { p.activities[0].ageBands = []; }],
    ['no equipment', 'football', p => { p.activities[0].equipment = []; }],
    ['a gated skill for young children', 'gymnastics', p => { p.activities[0].steps = ['Coach helps with a handstand.']; p.activities[0].ageBands = ['3-5']; }],
    ['a gated skill without its mats', 'gymnastics', p => { p.activities[0].steps = ['Coach helps with a handstand.']; p.activities[0].ageBands = ['9-12']; p.activities[0].equipment = ['open floor space']; }],
    ['the rules of one specialisation', 'gymnastics', p => { p.activities[0] = { ...p.activities[0], steps: ['Coach watches ten small bounces.'], ageBands: ['3-5'], tags: { specialisations: ['trampoline'] } }; }],
    ['a safety check nobody signed', 'football', p => { p.review.safetyChecked = false; }],
    ['a danger in ordinary words', 'football', p => { p.activities[0].steps = ['Head the ball back to the coach ten times.']; }],
    ['basic kit that needs an adult', 'football', p => { p.basicKit = ['trampoline']; }],
    ['a lesson without kit', 'football', p => { p.sessionTemplates[0].equipment = []; p.sessionTemplates[0].materials = []; }],
    ['a movement mark taken away', 'football', p => { p.physical = false; }],
    ['nothing says who watches', 'football', p => { const a = p.activities[0]; a.preparation = ['None.']; a.steps = ['Play.']; a.easier = a.harder = 'Play.'; }],
    ['a lesson without a close', 'drawing', p => { p.sessionTemplates[0].stages = p.sessionTemplates[0].stages.filter(s => s.kind !== 'close'); }],
    ['a part without steps', 'drawing', p => { p.sessionTemplates[0].stages[1].steps = []; }],
    ['a month of three weeks', 'drawing', p => { p.roadmaps[0].weeks.pop(); }],
    ['a week that points at nothing', 'drawing', p => { p.roadmaps[0].weeks[0].templateIds = ['nowhere']; }],
    ['a week with no lesson for its age', 'drawing', p => { for (const t of p.sessionTemplates) t.ageBands = ['6-8']; p.roadmaps[0].ageBands = ['3-5']; }],
    ['an activity of 45 minutes', 'drawing', p => { p.activities[0].minutes = 45; }],
    ['too few lessons', 'drawing', p => { p.sessionTemplates.splice(3); }],
    ['a promise', 'drawing', p => { p.faqDefaults.learn = 'Guaranteed results.'; }],
    ['selling', 'drawing', p => { p.activities[0].title = 'Upsell the camp'; }],
    ['a phone number', 'drawing', p => { p.faqDefaults.bring = 'Call 98765 43210.'; }],
    ['a link', 'drawing', p => { p.faqDefaults.bring = 'See www.example.org'; }],
    ['an unknown tag', 'drawing', p => { p.activities[0].tags = { colour: ['red'] } as never; }],
    ['another subject’s specialisation', 'drawing', p => { p.activities[0].tags = { specialisations: ['kathak'] }; }],
    ['an unknown stage', 'drawing', p => { p.activities[0].tags = { stages: [13 as never] }; }],
    ['feedback words for something not observed', 'drawing', p => { p.feedbackWords = [{ id: 'fw-1', dimension: 'goal scoring', words: ['aims'] }]; }],
    ['a tip without words', 'drawing', p => { p.tips = [{ id: 't-1', title: ' ', text: 'x' }]; }],
  ];
  it.each(cases)('%s', async (_, code, change) => {
    const pack = structuredClone(await loadPack(code)) as ExpertisePack; change(pack);
    expect(courseErrors(pack), 'the app').not.toEqual([]);
    await aside(async () => {
      const row = course(pack); if (code !== 'drawing') row.rules = course(await loadPack(code)).rules; // the rules stay, whatever the draft says
      await load(row); await db.exec('savepoint s'); const r = await publish(`course:${code}`); expect(r.error, r.message).toBe('22023'); expect(r.message).toContain('Not published.');
    });
  });
  it('QA’s dangerous lines (Q280C-SAF-13): the database and the app agree on each', async () => {
    for (const [code, words] of HOSTILE) { const pack = structuredClone(await loadPack(code)) as ExpertisePack; if (pack.code === 'general') continue; Object.assign(pack.activities[0], { title: 'New game', objective: 'Practise together.', preparation: ['Coach stays close.'], steps: [words], easier: 'Slowly.', harder: 'Again.' });
      await aside(async () => { await load(course(pack)); expect((await publish(`course:${pack.code}`)).error !== '', `${code}: ${words}`).toBe(courseErrors(pack).length > 0); }); }
  }, 60_000);
  it('kit that never stands alone: a pool item without the adult at the water, however harmless its words', async () => {
    const pack = structuredClone(await loadPack('football')) as ExpertisePack, at = (kit: string[]) => { pack.activities[0].equipment = ['open floor space', 'soft ball', 'cones', ...kit]; return courseRow(pack, SAFETY_RULES, SATISFIES, DANGERS, { 'shallow pool': ['qualified adult at the water'] }); };
    await aside(async () => { await load(at(['Shallow pool'])); expect((await publish('course:football')).message).toContain('shallow pool needs qualified adult at the water beside it'); });
    await aside(async () => { await load(at(['shallow pool', 'qualified adult at the water'])); expect((await publish('course:football')).error).toBe(''); });
  });
  it('a movement course without any safety rules, and a picture that is not on the list', async () => {
    await aside(async () => { const row = course(await loadPack('football')); await load({ ...row, rules: row.rules.filter((r: any) => ['*', '+'].includes(r.specialisation)) }); expect((await publish('course:football')).message).toContain('without safety rules'); });
    await aside(async () => { const p = structuredClone(await loadPack('drawing')) as ExpertisePack; p.activities[0].tags = { pictureId: 'activity/nowhere' }; await load(course(p)); expect((await publish('course:drawing')).message).toContain('picture'); });
    await aside(async () => { const p = structuredClone(await loadPack('drawing')) as ExpertisePack; p.activities[0].tags = { pictureId: PICTURES.find(x => x.id === 'activity/drawing')!.id, coachTypes: ['home_tutor'], stages: [7], placeTypes: ['studio'], specialisations: ['watercolour'] };
      expect(courseErrors(p)).toEqual([]); await load(course(p)); expect((await publish('course:drawing')).error).toBe(''); });
  });
});

describe('safety rules', () => {
  it('match the same words in the database as in the app', async () => {
    await owner(); const packs = await Promise.all(ALL_PACK_CODES.map(c => loadPack(c))), rules = [...Object.values(SAFETY_RULES).flat(), ...DANGERS];
    const words = [...new Set([...rules.flatMap(r => [r.label, 'alternative' in r ? r.alternative : r.label, ...r.match.source.replace(/\\b/g, ' ').split(/[|()?\\[\]]/)]), 'rolled a trolley', 'flipside', 'one leg', 'single-leg', 'racing', 'raced', 'braces', 'divide', 'kick to the head', 'mini games', ...HOSTILE.map(h => h[1]), ...packs.flatMap(p => p.activities.flatMap(a => [a.title, ...a.steps, a.harder]))])];
    const { rows } = await run('select r.n::int as rule, array_agg(w.n::int order by w.n) filter (where w.t ~* r.p) as hits from unnest($1::text[]) with ordinality r(p, n) cross join unnest($2::text[]) with ordinality w(t, n) group by r.n order by r.n', [rules.map(r => pattern(r.match)), words]);
    expect(rows).toHaveLength(rules.length); rows.forEach((row, i) => expect(row.hits ?? [], String(rules[i].match)).toEqual(words.flatMap((w, n) => (rules[i].match.test(w) ? [n + 1] : []))));
  });
  it('a pattern the database would read differently stops the load', () => { for (const re of [/a(?=b)/i, /a/, /\p{L}/iu]) expect(() => pattern(re)).toThrow('cannot be checked'); });
});

describe('coach types', () => {
  const entry = { coachType: 'home_tutor', version: 1, label: 'Home tutor', nextActions: [{ id: 'ht-plan', title: 'Plan the next home class', text: 'Pick one small idea.', tags: { stages: [7] } }], tips: [], growthIdeas: [], emptyStates: [] };
  it('load, publish and read back like a course', async () => { await aside(async () => {
    await db.exec(`delete from public.library_course where id = 'coach:home_tutor'`); // the real one may be loaded already
    expect(await load(coachRow(entry))).toBe(2); expect((await publish('coach:home_tutor')).rows[0].v).toBe(1);
    expect(await one(`select content from public.library_course_release where course_id = 'coach:home_tutor'`)).toEqual(entry); }); });
  it('are refused without a next action', async () => { await aside(async () => { await load(coachRow({ ...entry, nextActions: [] })); expect((await publish('coach:home_tutor')).message).toContain('next action'); }); });
});

describe('course codes (202612233010)', () => {
  it('every subject of the app can be stored, and an unknown one still cannot', async () => { await aside(async () => {
    await as(coach); expect((await run('insert into public.coach_persona(user_id, expertise) values ($1, $2::text[])', [coach, Object.keys(PACK_MANIFESTS)])).error).toBe('');
    for (const c of Object.keys(PACK_MANIFESTS)) expect((await run('select public.coach_persona_save($1)', [JSON.stringify({ primary: c })])).error, c).toBe('');
    await db.exec('savepoint s'); expect((await run(`select public.coach_persona_save('{"primary":"parkour"}')`)).error).toBe('22023'); await db.exec('rollback to savepoint s');
    await owner(); const checks = await one(`select string_agg(pg_get_constraintdef(oid), ' ') from pg_constraint where conname = 'session_plans_pack_check'`); for (const c of Object.keys(PACK_MANIFESTS)) expect(checks).toContain(`'${c}'`); }); });
});
