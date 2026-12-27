// The steps of a teaching plan, which every family of the class reads: supabase/candidates/202612231970_v6_plan_names.sql on a DISPOSABLE in-memory database. Fictional names only. V6-R-26, AGENTS.md A8.
// PLAN_NAMES_RED=1 runs it without the file. WRITE_COURSE_LINES=1 writes the ready course lines into the file again after a course changed (a new candidate is needed if this one is already applied).
import { readFileSync, writeFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES } from '../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from './support/courses';
import copy from '../src/library/data/copy/app.en.json';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.PLAN_NAMES_RED === '1', FILE = 'supabase/candidates/202612231970_v6_plan_names.sql', MARK = '$lines$';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, academy, batch] = [1, 11, 31].map(id);
let db: PGlite;
const courseLines = async () => {
  const lines = new Set<string>();
  for (const code of ALL_PACK_CODES) {
    const p = await PACK_LOADERS[code]!(); // the course itself: loadPack gives the general one for a course that is on hold
    for (const r of p.roadmaps) for (const w of r.weeks) lines.add(w.theme.trim());
    for (const t of p.sessionTemplates) lines.add(t.title.trim());
  }
  for (const [k, v] of Object.entries(copy as Record<string, unknown>)) if (/^profprev\.week-\d-/.test(k)) for (const x of [v].flat()) lines.add(String(x).trim());
  return [...lines].sort();
};
beforeAll(async () => {
  if (process.env.WRITE_COURSE_LINES === '1') {
    const [before, , after] = readFileSync(FILE, 'utf8').split(MARK);
    writeFileSync(FILE, [before, (await courseLines()).join('\n'), after].join(MARK));
  }
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
    '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202612061000_child_cards', ...l5Candidates().filter(f => !f.startsWith('202612141827_')), '202612141860_teaching_path_curriculum_version', '202612231930_v6_child_names',
    ...(RED ? [] : ['202612231970_v6_plan_names', '202612231970_v6_plan_names'])]) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8')); // the last twice: re-runnable
  await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [owner, 'o@example.test']);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay')`, [batch, academy]);
  for (const [i, n] of ['Om', 'S. Anand', 'Rhythm', 'Zoë'].entries()) await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [id(21 + i), academy, n]);
  await db.query(`insert into public.students(academy_id,name,archived_at) values ($1,'Kabir',now())`, [academy]);
}, 90_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec(`reset role; begin; set request.jwt.claim.sub='${owner}'; set role authenticated`); });
afterEach(async () => { await db.exec('rollback; reset role'); });

type Stage = { name: string; when: string; acts: string[]; signs: string[] };
const stage = (part: Partial<Stage> = {}): Stage => ({ name: 'Shapes', when: 'Week 1', acts: ['Roll clay'], signs: ['Uses both hands'], ...part });
const fails = async (q: string, p: unknown[]) => {
  await db.exec('savepoint s');
  try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; }
};
const publish = (...st: Stage[]) => fails('select public.publish_teaching_path($1,$2::jsonb)', [batch, JSON.stringify(st)]);

describe('sharing a teaching plan with families', () => {
  it.each<[string, Partial<Stage>]>([['its name', { name: 'Om leads the group' }], ['when', { when: 'When Anand is back' }], ['an activity', { acts: ['Roll clay', 'Paint with Zoe'] }], ['a sign', { signs: ['Shares like Rhythm does'] }]])('a child named in %s is refused, without saying the name', async (_, part) => {
    const r = await publish(stage(), stage(part));
    expect(r).toMatch(/^22023 The plan names a child/); expect(r).not.toMatch(/\b(om|anand|zoe|rhythm)\b/i);
  });
  it('the versioned way is covered too, and nothing is kept', async () => {
    expect(await fails('select public.publish_teaching_path_versioned($1,$2::jsonb,3)', [batch, JSON.stringify([stage({ name: 'Om leads' })])])).toMatch(/^22023 The plan names/);
    await db.exec('reset role'); expect((await db.query('select 1 from public.batch_teaching_paths')).rows).toEqual([]);
  });
  it('a plan without a name is shared; so is one that names a child who left, as with a class message', async () => { expect(await publish(stage())).toBe(''); expect(await publish(stage({ name: 'Kabir’s old plan' }))).toBe(''); });
  it('a ready course can always be shared, word for word, even when a child is called like a word in it', async () => {
    await db.exec('reset role');
    const lines = await courseLines(), words = [...new Set(lines.join(' ').match(/[A-Za-z]{3,}/g))];
    await db.query('insert into public.students(academy_id,name) select $1, w from unnest($2::text[]) w', [academy, words]); await db.exec('set role authenticated');
    for (let i = 0; i < lines.length; i += 24) {
      const four = [0, 1, 2, 3].map(k => stage({ name: lines[(i + k * 6) % lines.length], when: `Week ${k + 1}`, acts: lines.slice(i + k * 6, i + k * 6 + 6), signs: [] }));
      expect(await publish(...four), lines.slice(i, i + 24).join(' | ')).toBe('');
    }
  }, 60_000);
  /** Not in a course any more, but a month approved before 25 Dec 2026 may hold it. */
  const EARLIER = ['Serve with rhythm', /* before 27 Dec 2026 (QA-DEF-14023) */ 'Fractions and percent', 'Working in layers', 'Patterns from Mithila', 'Design for someone', 'New eyes on an old tale'];
  it.skipIf(RED)('the list holds exactly the lines of today’s courses, and those of months approved earlier', async () => { await db.exec('reset role'); const now = await courseLines(), held = (await db.query<{ l: string[] }>('select coach_private.course_lines() l')).rows[0].l; expect(now.filter(l => EARLIER.includes(l))).toEqual([]); expect(held.filter(l => !EARLIER.includes(l))).toEqual(now); expect(held).toEqual(expect.arrayContaining(EARLIER)); });
  it.skipIf(RED)('the helper is private', async () => { expect(await fails('select coach_private.course_lines()', [])).toMatch(/^42501 /); });
});
