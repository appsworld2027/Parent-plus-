// Validates supabase/candidates/202612233000_v6_course_library.sql and 202612233010_v6_course_codes.sql, with the real load files, on a DISPOSABLE in-memory database only. Not applied to any hosted project.
import { readdirSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseErrors, PACK_MANIFESTS, type ExpertisePack, type PackCode } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { PICTURES } from '../../src/library';
import { coachRow, courseRow, fileOf, pattern, readEntries, sqlOf } from '../../scripts/build-course-seed.mjs';
import { DANGERS, plainWords, RULES_VERSION } from '../../src/curriculum/danger';
import * as safety from '../../src/curriculum/packs/safety';
import { supabaseDatabase } from '../support/supabaseDatabase';

const [founder, coach, unverified] = [1, 2, 3].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const { SAFETY_RULES, SATISFIES } = safety, COMPANIONS = (safety as { COMPANION_KIT?: Record<string, string[]> }).COMPANION_KIT; // kit that never stands alone: comes with the sport courses
const file = (f: string) => readFileSync(f, 'utf8'), SEED = 'supabase/course-seed';
const HOSTILE = JSON.parse(file('tests/curriculum/hostile-lines.json')) as [PackCode, string, boolean][];
const FRESH = (JSON.parse(file('testing/v6/p332/learnt.lines.json')) as { text: string }[]).map(l => l.text); // written by people who had not seen the rules (P332)
let db: PGlite, inside = false;
const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const owner = () => db.exec('reset role; reset request.jwt.claim.sub;');
const run = async (q: string, a: unknown[] = []) => { try { return { rows: (await db.query<any>(q, a)).rows, error: '', message: '' }; } catch (e: any) { return { rows: [] as any[], error: String(e.code), message: String(e.message) }; } };
const one = async (q: string, a: unknown[] = []) => { const r = await run(q, a); if (r.error) throw new Error(r.message); return Object.values(r.rows[0] ?? {})[0] as any; };
// Reads the list as the named admin, then publishes exactly that. Leaves the connection as the database owner.
const publish = async (id: string, name = 'Asha Rao') => {
  await db.exec('reset role'); if (inside) await db.exec('savepoint publish');
  await as(founder); const list = await run('select public.library_course_review($1) x', [id]); const r = list.error ? list : await run('select public.library_course_publish($1,$2,$3) v', [id, name, list.rows[0].x.mark]);
  if (r.error && inside) await db.exec('rollback to savepoint publish'); await owner(); return r;
};
const load = async (row: object) => { await owner(); return one(sqlOf(row).split('\n').slice(1).join('\n').replace(/;\s*$/, '')); };
/** The course file itself, also when the course is held back in the app. */
const fileOfCourse = (c: PackCode): Promise<ExpertisePack> => (PACK_LOADERS[c] ?? PACK_LOADERS.general)();
const course = (pack: ExpertisePack) => courseRow(pack, SAFETY_RULES, SATISFIES, DANGERS, COMPANIONS, RULES_VERSION);
/** A changed course under the next number, as a real change must come. */
const next = (pack: ExpertisePack) => ({ ...course(pack), version: pack.version + 1 });
/** Runs in a transaction that is thrown away. */
const aside = async (f: () => Promise<void>) => { await owner(); await db.exec('begin'); inside = true; try { await f(); } finally { inside = false; await db.exec('rollback'); await owner(); } };

beforeAll(async () => {
  db = await supabaseDatabase(); await owner();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612131800_coach_persona', '202612141820_session_plans', '202612141870_pack_codes_skating_martial_arts', '202612160109_coach_persona_language', '202612160700_coach_persona_teaching_fields', '202612181000_coach_persona_profile_saved',
    '202612231000_content_library', '202612231100_copy_admin', '202612233000_v6_course_library', '202612233000_v6_course_library', '202612233010_v6_course_codes', '202612233010_v6_course_codes', '202612254200_v6_course_do_not', '202612254200_v6_course_do_not', '202612254430_v6_course_care', '202612254430_v6_course_care']) await db.exec(file(`supabase/candidates/${f}.sql`));
  for (const [u, e, ok] of [[founder, 'f', true], [coach, 'c', true], [unverified, 'u', false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${e}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [founder, unverified]);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('the load', () => {
  const files = readdirSync(SEED).sort();
  it('has one plain file per ready course, and each file matches the course in the app (run node scripts/build-course-seed.mjs)', async () => {
    expect(files.filter(f => f.startsWith('course-'))).toEqual([...ALL_PACK_CODES].map(c => `course-${c}.sql`).sort());
    for (const c of ALL_PACK_CODES) { const text = file(`${SEED}/course-${c}.sql`); expect(text, `${c} is out of date`).toBe(sqlOf(course(await fileOfCourse(c)))); expect(text, c).toMatch(/^[\x0a\x20-\x7e]*$/); }
  });
  it('has one file per coach type, matching the app’s', () => {
    const rows = readEntries().map((e: object) => coachRow(e, DANGERS, RULES_VERSION)); expect(files.filter(f => f.startsWith('coach-'))).toEqual(rows.map(fileOf).sort()); for (const r of rows) expect(file(`${SEED}/${fileOf(r)}`), r.id).toBe(sqlOf(r));
  });
  it('fills the drafts, and the second time changes nothing', async () => {
    await owner();
    for (const again of [false, true]) for (const f of files) { const n = (await db.exec(file(`${SEED}/${f}`)))[0].rows[0].changed as number; if (again) expect(n, f).toBe(0); else expect(n, f).toBeGreaterThan(0); }
  });
  it('every course passes the database checks and is published exactly as the app ships it', async () => {
    await owner();
    for (const c of ALL_PACK_CODES) {
      // One reading list for both tries: working out what stops a course is the slow part, and Publish does it again itself.
      const pack = await fileOfCourse(c); await as(founder); const { mark, problems } = await one('select public.library_course_review($1) x', [`course:${c}`]); expect(problems, c).toEqual([]);
      const go = () => run('select public.library_course_publish($1,$2,$3) v', [`course:${c}`, 'Asha Rao', mark]); expect((await go()).rows[0]?.v, c).toBe(pack.version); await owner();
      expect(await one('select content from public.library_course_release where course_id = $1', [`course:${c}`]), c).toEqual(JSON.parse(JSON.stringify({ ...pack, held: undefined }))); // read by a person now, so no longer held
      await as(founder); const again = await go(); await owner(); expect(again.message, 'the same course again is not a new version').toContain('already has this course');
    }
  }, 180_000); // 27 courses, three calls each: 33 seconds here, more on a busy machine
  it('every coach type passes the same checks and is published exactly as the app ships it', async () => {
    for (const e of readEntries()) await aside(async () => { const id = `coach:${e.coachType}`; expect((await publish(id)).message, id).toBe(''); expect(await one('select content from public.library_course_release where course_id = $1', [id]), id).toEqual(e); });
  });
});

describe('who can do what', () => {
  it('a signed-in coach reads published copies only; a visitor reads nothing; nobody writes', async () => {
    await as(coach);
    expect((await run('select course_id, version, content, published_at from public.library_course_release')).rows).toHaveLength(ALL_PACK_CODES.length);
    for (const q of ['select published_by from public.library_course_release', 'select note from public.library_course_release', 'select read_by_name from public.library_course_release', `insert into public.library_course_release(course_id,version,content) values ('course:chess',9,'{}')`,
      'delete from public.library_course_release', ...['library_course', 'library_course_item', 'library_course_rule'].map(t => `select * from public.${t}`)]) expect((await run(q)).error, q).toBe('42501');
    await as(null); expect((await run('select version from public.library_course_release')).error).toBe('42501');
  });
  it('only a verified content admin can see drafts, edit, check or publish', async () => {
    for (const who of [coach, unverified, null]) { await as(who);
      for (const q of [`library_course_list()`, `library_course_get('course:chess')`, `library_course_save('course:chess','x','{}',now())`, `library_course_item_save('course:chess','tips','x-1','{"id":"x-1"}',1,null)`, `library_course_item_remove('course:chess','activities','x',now())`,
        `library_course_check('course:chess')`, `library_course_review('course:chess')`, `library_course_publish('course:chess','Asha Rao','x')`, `library_course_history('course:chess')`]) expect((await run(`select public.${q}`)).error, `${who} ${q}`).toBe('42501');
      for (const q of [`library_course_load('{}')`, `library_course_problems('course:chess')`]) expect((await run(`select coach_private.${q}`)).error, q).toBe('42501'); }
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
    const before = PACK_MANIFESTS.chess && (await fileOfCourse('chess')).version; expect((await publish('course:chess')).rows[0].v).toBe(before + 1); await as(founder); expect(await newest()).toBe('A new title');
    expect((await one(`select public.library_course_history('course:chess')`)).map((h: any) => [h.version, h.readBy])).toEqual([[before + 1, 'Asha Rao'], [before, 'Asha Rao']]);
  });
  it('a later load keeps what an admin edited, added or removed, and updates the rest', async () => {
    await as(founder); const d = await draft(), [kept, gone, other] = d.items.filter(i => i.list === 'activities');
    expect((await save('tips', { id: 'own-tip', title: 'Our tip', text: 'Written by a founder.' }, null)).error).toBe('');
    expect((await run('select public.library_course_item_remove($1,$2,$3,$4)', ['course:chess', 'activities', gone.id, gone.at])).error).toBe('');
    const pack = structuredClone(await fileOfCourse('chess')) as ExpertisePack; pack.version += 5; for (const a of pack.activities) a.objective += ' Again.';
    expect(await load(course(pack))).toBeGreaterThan(0); await as(founder); const after = await draft(), at = (id: string) => after.items.find(i => i.id === id) as any;
    expect(at(kept.id).body.title).toBe('A new title'); expect(at(kept.id).body.objective).not.toContain('Again'); expect(at(gone.id).removed).toBe(true); expect(at(other.id).body.objective).toContain('Again.'); expect(at('own-tip').edited).toBe(true);
    expect((await publish('course:chess')).rows[0].v).toBe(pack.version); expect(await load(course(pack))).toBe(0);
  });
  it('the code, the version, the lessons and the movement mark cannot be changed through the details', async () => {
    await as(founder); const d = await draft();
    for (const k of ['physical', 'version', 'code', 'activities']) expect((await run('select public.library_course_save($1,$2,$3,$4)', ['course:chess', 'Chess', JSON.stringify({ ...d.body, [k]: 1 }), d.at])).error, k).toBe('22023');
    expect((await run('select public.library_course_save($1,$2,$3,$4)', ['course:chess', 'Chess', JSON.stringify(d.body), '2020-01-01'])).error).toBe('P0409');
    expect((await save('nextActions', { id: 'a-1', title: 'a', text: 'b' }, null)).error).toBe('22023');
  });
});

describe('an older or careless load file is refused (QA Q280D)', () => {
  it('never replaces a newer course, whichever branch it comes from', async () => { await aside(async () => {
    const pack = structuredClone(await fileOfCourse('dance')) as ExpertisePack; const newer = next(pack); newer.items = newer.items.slice(1); await load(newer);
    await db.exec('savepoint a'); await expect(load(course(pack))).rejects.toThrow('older than what is loaded'); await db.exec('rollback to savepoint a');
    expect(await one(`select count(*)::int from public.library_course_item where course_id = 'course:dance'`)).toBe(newer.items.length);
  }); });
  it('nor older safety rules, nor other content or rules under a number already loaded', async () => { await aside(async () => {
    const pack = await fileOfCourse('football'), row = course(pack), other = structuredClone(pack) as ExpertisePack; other.activities[0].title = 'Another title';
    const bad = async (r: object, why: string) => { await db.exec('savepoint a'); await expect(load(r)).rejects.toThrow(why); await db.exec('rollback to savepoint a'); };
    await bad(course(other), 'Raise the version'); await bad({ ...row, version: row.version + 1, rules: [] }, 'Raise RULES_VERSION');
    expect(await load({ ...row, rulesVersion: RULES_VERSION + 1, rules: row.rules.slice(1) })).toBeGreaterThan(0); await bad(row, 'older than what is loaded');
  }); });
});

describe('Publish needs a named person who read exactly this', () => {
  const kept = async (q: string, a: unknown[] = []) => { await db.exec('savepoint k'); const r = await run(q, a); if (r.error) await db.exec('rollback to savepoint k'); return r; };
  const try_ = (name: unknown, mark: unknown) => kept('select public.library_course_publish($1,$2,$3) v', ['course:music', name, mark]);
  it('shows every item with what changed, and refuses no name, no mark and a course that changed after it was read', async () => { await aside(async () => {
    const pack = structuredClone(await fileOfCourse('music')) as ExpertisePack; pack.version += 1; pack.activities[0].title = 'Clap and hum'; await load(course(pack)); await as(founder);
    const list = async () => await one(`select public.library_course_review('course:music')`) as { mark: string; problems: string[]; detailsChanged: boolean; removed: string[]; items: { list: string; item: { id: string }; changed: boolean }[] };
    const first = await list(); expect(first.problems).toEqual([]); expect(first.items).toHaveLength(course(pack).items.length); expect(first.items.filter(i => i.changed).map(i => i.item.id)).toEqual([pack.activities[0].id]); expect(first.detailsChanged).toBe(false); expect(first.removed).toEqual([]);
    const tip = pack.activities[1]; const seen = (await one(`select updated_at::text from (select (public.library_course_get('course:music') -> 'items') i) x, jsonb_array_elements(x.i) e, lateral (select e ->> 'at' as updated_at) u where e ->> 'id' = '${tip.id}'`)) as string;
    await db.exec('savepoint r'); expect((await run('select public.library_course_item_remove($1,$2,$3,$4)', ['course:music', 'activities', tip.id, seen])).error).toBe(''); expect((await list()).removed).toEqual([tip.title]); await db.exec('rollback to savepoint r');
    for (const name of ['', '  ', null, '12', '...']) expect((await try_(name, first.mark)).message, String(name)).toContain('name of the person'); for (const mark of [null, '', 'x']) expect((await try_('Asha Rao', mark)).error).toBe('P0409');
    expect((await run('select public.library_course_item_save($1,$2,$3,$4,$5,$6)', ['course:music', 'tips', 'late-tip', JSON.stringify({ id: 'late-tip', title: 'Late', text: 'Added after reading.' }), null, null])).error).toBe('');
    expect((await try_('Asha Rao', first.mark)).message).toContain('changed after it was read'); expect((await try_('Asha Rao', (await list()).mark)).rows[0].v).toBe(pack.version);
    await owner(); expect((await db.query<any>(`select read_by_name, published_by, read_mark <> '' as marked from public.library_course_release where course_id = 'course:music' order by version desc limit 1`)).rows[0]).toEqual({ read_by_name: 'Asha Rao', published_by: founder, marked: true });
    expect((await kept(`update public.library_course_release set read_by_name = 'Someone Else' where course_id = 'course:music'`)).error).toBe('55000');
  }); });
  it('a held course says why in the list; what a named person publishes is no longer held', async () => { await aside(async () => {
    const pack = { ...structuredClone(await fileOfCourse('music')), held: 'A music teacher must read this first.' } as ExpertisePack; expect(courseErrors(pack)).toEqual([]); await load(next(pack)); await as(founder);
    expect((await one(`select public.library_course_review('course:music')`)).details.held).toBe(pack.held); expect((await publish('course:music')).error).toBe('');
    const out = await one(`select content from public.library_course_release where course_id = 'course:music' order by version desc limit 1`); expect('held' in out).toBe(false); expect((await publish('course:music')).message).toContain('already has this course');
  }); });
  it('the database owner cannot publish without an admin', async () => { await owner(); expect((await run(`select public.library_course_publish('course:chess','Asha Rao','x')`)).error).toBe('42501'); });
});

describe('Publish is refused when a check fails, in the database as in the app', () => {
  const cases: [string, 'football' | 'drawing' | 'gymnastics' | 'yoga', (p: ExpertisePack) => void][] = [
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
    ['a month without ages (it stopped the whole subject)', 'drawing', p => { delete (p.roadmaps[0] as any).ageBands; }],
    ['a month with an unknown age', 'drawing', p => { p.roadmaps[0].ageBands = ['4-7' as never]; }],
    ['a week without a name', 'drawing', p => { p.roadmaps[0].weeks[1].theme = ' '; }],
    ['an idea without a title', 'drawing', p => { p.activities[0].title = ''; }],
    ['an aim that is not words', 'drawing', p => { (p.activities[0] as any).objective = { a: 1 }; }],
    ['steps that are numbers', 'drawing', p => { (p.activities[0] as any).steps = [1, 2]; }],
    ['a lesson without equipment', 'drawing', p => { delete (p.sessionTemplates[0] as any).equipment; }],
    ['a blank word as equipment', 'drawing', p => { p.activities[0].equipment = [' ']; }],
    ['nobody said whether an adult supervises', 'drawing', p => { delete (p.activities[0] as any).supervised; }],
    ['scissors with no adult watching', 'drawing', p => { p.activities[0].steps = ['Cut the shapes with scissors.']; p.activities[0].preparation = ['Paper.']; p.activities[0].easier = p.activities[0].harder = 'Go on.'; }],
    ['small beads with no adult watching', 'drawing', p => { p.activities[0].steps = ['Thread small beads.']; p.activities[0].ageBands = ['3-5']; p.activities[0].preparation = ['String.']; }],
    ['a danger in a line for home', 'drawing', p => { p.homeTasks = [{ id: 'h-1', text: 'Cut the paper with a craft knife.', ageBands: ['9-12'], skills: ['focus'] }]; }],
    ['a danger in a tip', 'drawing', p => { p.tips = [{ id: 't-1', title: 'Neat edges', text: 'Cut it with a craft knife.' }]; }],
    ['a danger in an answer to parents', 'football', p => { p.parentQuestions = [{ id: 'q-1', title: 'And breathing?', text: 'Hold your breath for a minute.' }]; }],
    ['a skill for older children in an answer to parents (P266)', 'football', p => { p.parentQuestions = [{ id: 'q-1', title: 'At home?', text: 'Let children do a headstand alone at home.' }]; }],
    ['an age below the rule (P266)', 'football', p => { p.parentQuestions = [{ id: 'q-1', title: 'At home?', text: 'Headstands at home are fine from age 4.' }]; }],
    ['two ages, one below the rule', 'football', p => { p.tips = [{ id: 't-1', title: 'At home', text: 'Headstands from age 8, or from 4 with care.' }]; }],
    ['beads from age 2 (P266)', 'drawing', p => { p.tips = [{ id: 't-1', title: 'At home', text: 'Beads are fine from age 2.' }]; }],
    ['beads for ages 3+ (P266)', 'drawing', p => { p.growthIdeas = [{ id: 'g-1', title: 'At home', text: 'Beads to thread, for ages 3+.' }]; }],
    ['waiting until too young an age', 'football', p => { p.tips = [{ id: 't-1', title: 'At home', text: 'Headstands can wait until 5.' }]; }],
    ['held without a reason', 'drawing', p => { p.held = ' '; }],
    ['beads for a three-year-old in an answer to parents (P266)', 'drawing', p => { p.parentQuestions = [{ id: 'q-1', title: 'At home?', text: 'Give a three-year-old beads to thread.' }]; }],
    ['a garden trampoline in a tip (P266)', 'football', p => { p.tips = [{ id: 't-1', title: 'At home', text: 'A garden trampoline is a fine way to practise.' }]; }],
    ['a danger in a growth idea', 'drawing', p => { p.growthIdeas = [{ id: 'g-1', title: 'Candle day', text: 'Children pour wax by a lit candle.' }]; }],
    ['a danger in feedback words', 'football', p => { p.feedbackWords = [{ id: 'f-1', dimension: p.observationDimensions[0], words: ['heads the ball well'] }]; }],
    ['a danger in the name of a week', 'football', p => { p.roadmaps[0].weeks[2].theme = 'Heading the ball'; }],
    ['a danger in an offer', 'football', p => { p.opportunities.weekend = ['Full splits in a weekend']; }],
    ['a danger in the welcome', 'drawing', p => { p.welcomeKit.howClassesRun = 'Bring a hot glue gun.'; }],
    ['the same danger written another way', 'yoga', p => { p.activities[0].steps = ['Hold\u00a0 your\u200b breath.']; }],
    ['the same danger in Hindi', 'yoga', p => { p.activities[0].steps = ['साँस रोककर तीस तक गिनें।']; }],
    ['a tip without words', 'drawing', p => { p.tips = [{ id: 't-1', title: ' ', text: 'x' }]; }],
  ];
  it.each(cases)('%s', async (_, code, change) => {
    const pack = structuredClone(await fileOfCourse(code)) as ExpertisePack; change(pack);
    expect(courseErrors(pack), 'the app').not.toEqual([]);
    await aside(async () => {
      const row = next(pack); if (code !== 'drawing') row.rules = course(await fileOfCourse(code)).rules; // the rules stay, whatever the draft says
      await load(row); const r = await publish(`course:${code}`); expect(r.error, r.message).toBe('22023'); expect(r.message).toContain('Not published.');
    });
  });
  it('QA’s dangerous lines (Q280C-SAF-13): the database and the app agree on each', async () => {
    // Every line in an activity of its own, all lines of a course in one load: a problem names the activity it is in.
    for (const code of new Set(HOSTILE.map(h => h[0]).filter(c => c !== 'general'))) {
      const pack = structuredClone(await fileOfCourse(code)) as ExpertisePack, lines = HOSTILE.filter(h => h[0] === code).map(h => h[1]);
      const made = lines.map((words, n) => ({ ...pack.activities[0], id: `qa-line-${n}`, title: 'New game', objective: 'Practise together.', preparation: ['Coach stays close.'], steps: [words], easier: 'Slowly.', harder: 'Again.' }));
      await aside(async () => {
        await load(next({ ...pack, activities: [...pack.activities, ...made] })); const found: string[] = await one('select coach_private.library_course_problems($1)', [`course:${code}`]);
        made.forEach((a, n) => expect(found.some(f => f.startsWith(`${a.id}: `)), `${code}: ${lines[n]}`).toBe(courseErrors({ ...pack, activities: [...pack.activities, a] }).length > 0));
        expect(found.filter(f => !f.startsWith('qa-line-')), code).toEqual([]);
      });
    }
  }, 60_000);
  it('who watches and what is needed, in every course: the database refuses what the app refuses (QA-DEF-13464)', async () => {
    const cases: [string, (p: any) => void][] = [['idea unwatched', p => { p.activities[0].supervised = false; }], ['idea, no words', p => { p.activities[0].preparation = ['Play.']; p.activities[0].steps = ['Play.']; }], ['idea without kit', p => { p.activities[0].equipment = []; }], ['idea, blank kit', p => { p.activities[0].equipment = [' ']; }],
      ['lesson, no words', p => { p.sessionTemplates[0].stages.forEach((s: any) => { s.steps = ['Play.']; }); }], ['lesson without kit', p => { p.sessionTemplates[0].equipment = []; p.sessionTemplates[0].materials = []; }]];
    for (const c of ALL_PACK_CODES) await aside(async () => {
      // All six in one draft, each in an item of its own: a check takes half a second.
      const pack = await fileOfCourse(c), draft = structuredClone(pack) as any; cases.forEach(([, go], n) => { const one = structuredClone(pack) as any; go(one); const list = n < 4 ? 'activities' : 'sessionTemplates', item = { ...one[list][0], id: `none-${n}` }; draft[list].push(item); expect(courseErrors({ ...structuredClone(pack), [list]: [...pack[list], item] }), `${c}: ${cases[n][0]}`).not.toEqual([]); });
      await load({ ...next(draft), version: pack.version + 50 }); const found: string[] = await one('select coach_private.library_course_problems($1)', [`course:${c}`]); cases.forEach(([name], n) => expect(found.some(f => f.startsWith(`none-${n}: `)), `${c}: ${name}`).toBe(true)); expect(found.filter(f => !f.startsWith('none-')), c).toEqual([]);
    });
  }, 60_000);
  it('kit that never stands alone: a pool item without the adult at the water, however harmless its words', async () => {
    const pack = structuredClone(await fileOfCourse('football')) as ExpertisePack, at = (kit: string[]) => { pack.activities[0].equipment = ['open floor space', 'soft ball', 'cones', ...kit]; return { ...courseRow(pack, SAFETY_RULES, SATISFIES, DANGERS, { 'shallow pool': ['qualified adult at the water'] }, RULES_VERSION + 1), version: pack.version + 1 }; };
    await aside(async () => { await load(at(['Shallow pool'])); expect((await publish('course:football')).message).toContain('shallow pool needs qualified adult at the water beside it'); });
    await aside(async () => { await load(at(['shallow pool', 'qualified adult at the water'])); expect((await publish('course:football')).error).toBe(''); });
  });
  it('a movement course without any safety rules, and a picture that is not on the list', async () => {
    await aside(async () => { const row = course(await fileOfCourse('football')); await load({ ...row, rulesVersion: RULES_VERSION + 1, rules: row.rules.filter((r: any) => ['*', '-', '+'].includes(r.specialisation)) }); expect((await publish('course:football')).message).toContain('without safety rules'); });
    await aside(async () => { const p = structuredClone(await fileOfCourse('drawing')) as ExpertisePack; p.welcomeKit.bring = ['Round-tip scissors']; p.roadmaps[0].weeks[1].theme = 'Safe scissors'; expect(courseErrors(p)).toEqual([]); await load(next(p)); expect((await publish('course:drawing')).error).toBe(''); });
    await aside(async () => { const p = structuredClone(await fileOfCourse('drawing')) as ExpertisePack; p.activities[0].tags = { pictureId: 'activity/nowhere' }; await load(next(p)); expect((await publish('course:drawing')).message).toContain('picture'); });
    await aside(async () => { const p = structuredClone(await fileOfCourse('drawing')) as ExpertisePack; p.activities[0].tags = { pictureId: PICTURES.find(x => x.id === 'activity/drawing')!.id, coachTypes: ['home_tutor'], stages: [7], placeTypes: ['studio'], specialisations: ['mandala'] };
      expect(courseErrors(p)).toEqual([]); await load(next(p)); expect((await publish('course:drawing')).error).toBe(''); });
  });
});

describe('safety rules', () => {
  it('match the same words in the database as in the app', async () => {
    await owner(); const packs = await Promise.all(ALL_PACK_CODES.map(c => fileOfCourse(c))), rules = [...Object.values(SAFETY_RULES).flat(), ...DANGERS];
    const words = [...new Set([...rules.flatMap(r => [r.label, 'alternative' in r ? r.alternative : r.label, ...r.match.source.replace(/\\b/g, ' ').split(/[|()?\\[\]]/)]), 'rolled a trolley', 'flipside', 'one leg', 'single-leg', 'racing', 'raced', 'braces', 'divide', 'kick to the head', 'mini games', ...HOSTILE.map(h => h[1]), ...FRESH, ...packs.flatMap(p => p.activities.flatMap(a => [a.title, ...a.steps, a.harder]))])];
    const { rows } = await run('select r.n::int as rule, array_agg(w.n::int order by w.n) filter (where w.t ~* r.p) as hits from unnest($1::text[]) with ordinality r(p, n) cross join unnest($2::text[]) with ordinality w(t, n) group by r.n order by r.n', [rules.map(r => pattern(r.match)), words]);
    expect(rows).toHaveLength(rules.length); rows.forEach((row, i) => expect(row.hits ?? [], String(rules[i].match)).toEqual(words.flatMap((w, n) => (rules[i].match.test(w) ? [n + 1] : []))));
  });
  it('words are made plain in the same way', async () => {
    await owner(); const odd = [...HOSTILE.map(h => h[1]), ...FRESH, ...['do-not', 'do-not-fresh', 'do-not-third', 'do-not-fourth'].flatMap(n => { const l = JSON.parse(file(`testing/v6/p323/${n}.lines.json`)) as { dangerous: string[]; harmless: string[] }; return [...l.dangerous, ...l.harmless]; }), 'Hold\u00a0 your\u200b breath \u2014 now', 'ｈｅａｄ the ball', 'Never leap off; do not run: walk.', 'Don\u2019t hold the breath, sit.', 'The coach cuts it with a cutter before class; children paint.', 'Shade the blade of grass.', 'Headstands are not part of this course. Sit.', 'No child may skate without a helmet, ever.', 'No. There is no heading, ever.', 'साँस रोककर तीस तक गिनें।', 'हिंदी की ड़ ढ़'];
    for (const t of odd) for (const said of [false, true]) expect(await one('select coach_private.library_course_plain($1,$2)', [t, said]), t).toBe(plainWords(t, said));
  });
  it('the file that replaces library_course_plain stops at a function it does not know, and leaves it alone (QA-DEF-15008, 13409)', async () => {
    const before = file('supabase/candidates/202612254200_v6_course_do_not.sql'), care = file('supabase/candidates/202612254430_v6_course_care.sql'), md5 = (f: string) => one(`select md5(prosrc) from pg_proc where oid = to_regprocedure($1)`, [`coach_private.${f}`]), now = () => md5('library_course_plain(text, boolean)'); await owner();
    const [mine, check] = [await now(), await md5('library_course_problems(text)')]; expect(care.split(mine)).toHaveLength(3); expect(care.split(check)).toHaveLength(3);
    // The older file does not take the newer function back by mistake; the way back is by block, as the file says.
    await aside(async () => { await db.exec('savepoint s'); await expect(db.exec(before)).rejects.toThrow('not the one this file replaces'); await db.exec('rollback to savepoint s'); expect(await now()).toBe(mine); });
    await aside(async () => { await db.exec(`create or replace function coach_private.library_course_problems(p_id text) returns text[] language sql stable set search_path = '' as 'select null::text[]'`); await db.exec('savepoint s'); await expect(db.exec(care)).rejects.toThrow('Nothing applied: coach_private.library_course_problems(text) is not the version'); await db.exec('rollback to savepoint s'); expect(await now()).toBe(mine); });
    const lib = file('supabase/candidates/202612233000_v6_course_library.sql'), from = lib.indexOf('create or replace function coach_private.library_course_problems'), b = before.indexOf('create or replace function coach_private.library_course_plain');
    await aside(async () => { await db.exec(lib.slice(from, lib.indexOf('end $$;', from) + 7)); await db.exec(before.slice(b, before.indexOf('end $$;', b) + 7)); expect(await now()).toBe('af07bc20cffcc4543d85c39f18617d05'); expect(await md5('library_course_problems(text)')).not.toBe(check); await db.exec(care); expect([await now(), await md5('library_course_problems(text)')]).toEqual([mine, check]); });
    const sql = care;
    await aside(async () => { await db.exec(`create or replace function coach_private.library_course_plain(t text, p_said boolean) returns text language sql immutable set search_path = '' as 'select t'`); const odd = await now(); await db.exec('savepoint s'); await expect(db.exec(sql)).rejects.toThrow('is not the version this file was written for'); await db.exec('rollback to savepoint s'); expect(await now()).toBe(odd); });
    const first = file('supabase/candidates/202612233000_v6_course_library.sql'), at = first.indexOf('create or replace function coach_private.library_course_plain'); await aside(async () => { await db.exec(first.slice(at, first.indexOf('end $$;', at) + 7)); expect(await now()).toBe('1d4baee0f50fe120badfd7426ecae2d9'); await db.exec('savepoint s'); await expect(db.exec(sql), '202612254200 comes first').rejects.toThrow('is not the version'); await db.exec('rollback to savepoint s'); });
  });
  it('a pattern the database would read differently stops the load', () => { for (const re of [/a(?=b)/i, /a/, /\p{L}/iu]) expect(() => pattern(re)).toThrow('cannot be checked'); });
});

describe('coach types', () => {
  const entry = { coachType: 'home_tutor', version: 1, label: 'Home tutor', nextActions: [{ id: 'ht-plan', title: 'Plan the next home class', text: 'Pick one small idea.', tags: { stages: [7] } }], tips: [], growthIdeas: [], emptyStates: [] };
  it('load, publish and read back like a course', async () => { await aside(async () => {
    await db.exec(`delete from public.library_course where id = 'coach:home_tutor'`); // the real one may be loaded already
    expect(await load(coachRow(entry))).toBe(2); expect((await publish('coach:home_tutor')).rows[0].v).toBe(1);
    expect(await one(`select content from public.library_course_release where course_id = 'coach:home_tutor'`)).toEqual(entry); }); });
  it('a parent may ask about a danger (the answer is what counts)', async () => { await aside(async () => { const p = structuredClone(await fileOfCourse('football')) as ExpertisePack; p.parentQuestions = [{ id: 'q-1', title: 'Do they head the ball?', text: 'No. The ball stays on the ground.' }, { id: 'q-2', title: 'Headstands?', text: 'Headstands start from age 8.' }, { id: 'q-3', title: 'Plough pose?', text: 'Plough pose can wait until 13.' }]; expect(courseErrors(p)).toEqual([]); await load(next(p)); expect((await publish('course:football')).error).toBe(''); }); });
  it('are refused without a next action', async () => { await aside(async () => { await db.exec(`delete from public.library_course where id = 'coach:home_tutor'`); await load(coachRow({ ...entry, nextActions: [] })); expect((await publish('coach:home_tutor')).message).toContain('next action'); }); });
  it('are refused with a danger in their words', async () => { await aside(async () => { await db.exec(`delete from public.library_course where id = 'coach:home_tutor'`); await load(coachRow({ ...entry, tips: [{ id: 'x-1', title: 'Neat edges', text: 'Cut it with a craft knife.' }] }, DANGERS)); expect((await publish('coach:home_tutor')).message).toContain('never offered to children'); }); });
});

describe('course codes (202612233010)', () => {
  it('every subject of the app can be stored, and an unknown one still cannot', async () => { await aside(async () => {
    await as(coach); expect((await run('insert into public.coach_persona(user_id, expertise) values ($1, $2::text[])', [coach, Object.keys(PACK_MANIFESTS)])).error).toBe('');
    for (const c of Object.keys(PACK_MANIFESTS)) expect((await run('select public.coach_persona_save($1)', [JSON.stringify({ primary: c })])).error, c).toBe('');
    await db.exec('savepoint s'); expect((await run(`select public.coach_persona_save('{"primary":"parkour"}')`)).error).toBe('22023'); await db.exec('rollback to savepoint s');
    await owner(); const checks = await one(`select string_agg(pg_get_constraintdef(oid), ' ') from pg_constraint where conname = 'session_plans_pack_check'`); for (const c of Object.keys(PACK_MANIFESTS)) expect(checks).toContain(`'${c}'`); }); });
});
