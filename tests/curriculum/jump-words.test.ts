// QA-DEF-13561 and 13573 (P280): "hop like a frog" in yoga and "then frogs" in gymnastics were offered to classes without mats. Every jump word of the whole library stands here, so a new one is looked at by somebody.
import { describe, expect, it } from 'vitest';
import { gateActivity, safeCourse, type AgeBand } from '../../src/curriculum';
import { COURSE_FILES } from '../support/courses';

const JUMP = /\b(?:hop(?:s|ped|ping|scotch)?|jump\w*|frogs?|leap\w*|spring(?:s|ing)?|bunny|bunnies|kangaroos?)\b/i;
const jumps = (v: unknown) => JUMP.test(JSON.stringify(v).replace(/hip[- ]hop/gi, '').replace(/\bfrog squats?\b/gi, ''));
const words = ({ id: _id, tags: _tags, equipment: _equipment, materials: _materials, templateIds: _templateIds, ...x }: Record<string, unknown>) => x;
const LISTS = ['sessionTemplates', 'activities', 'roadmaps', 'homeTasks'] as const;
/** Without mats, and right so. */
const FINE: Record<string, string> = {
  'phonetics ph-a-hop': 'the title of a game with sounds', 'drawing dr-a-sound': 'a jumpy line', 'maths ma-a-number-line': 'a paper frog on a number line',
  'chess ch-pieces-moves': 'the knight', 'chess ch-endgame-basics': 'the knight', 'chess ch-special-moves': 'the rook', 'chess ch-a-knight-tour': 'the knight', 'chess ch-a-castle': 'the rook',
  'calligraphy cl-spacing': 'a gap that jumps out', 'singing sn-sargam': 'between two notes', 'singing sn-listen-echo': 'between two notes', 'singing sn-a-swara-steps': 'between two notes',
  'singing sn-action-songs': 'a little frog in a song: one small jump on the spot, no landing skill', 'spoken_english se-action-songs': 'actions to words, small jumps on the spot, no landing skill',
  'football fb-footwork': 'low hops in shoes on open ground, where a mat is something to trip on', 'badminton bd-a-ready-bounce': 'a tiny hop in shoes on court', 'tennis tn-move-ready': 'a tiny hop in shoes on court', 'tennis tn-forehand': 'a tiny hop in shoes on court',
  'tennis tn-a-hop-ready': 'a tiny hop in shoes on court', 'basketball bb-stop-land': 'small hops in shoes on court', 'basketball bb-rebound': 'part of the game, in shoes on court, from 9', 'basketball bb-a-two-hand-grab': 'part of the game, in shoes on court, from 9',
};

describe('jump words in the whole library', () => {
  it('a lesson, idea, month or home task that says hop, jump, frog, leap or spring lists mats, or somebody has looked at it', async () => {
    const found = new Set<string>(); let courses = 0;
    for (const [code, load] of Object.entries(COURSE_FILES)) { const pack = (await load!()) as unknown as Record<string, unknown>, lessons = pack.sessionTemplates as { id: string; equipment: string[] }[]; courses++;
      const mats = (kit: string[] | undefined) => !!kit?.some(e => /\bmats?\b/i.test(e));
      for (const list of LISTS) ((pack[list] ?? []) as Record<string, unknown>[]).forEach((x, i) => {
        // A week of a month is held with its lessons, so it asks for mats when the lesson it is named after does.
        const parts = list === 'roadmaps' ? (x.weeks as { theme: string; templateIds: string[] }[]).filter(w => !mats(lessons.find(t => t.id === w.templateIds[0])?.equipment)).map(w => w.theme).concat(x.title as string) : words(x);
        if (jumps(parts) && !mats(x.equipment as string[] | undefined)) found.add(`${code} ${x.id ?? `${list}[${i}]`}`); }); }
    expect(courses).toBe(27); expect([...found].sort()).toEqual(Object.keys(FINE).sort());
  });
  it('gymnastics and yoga hold every one of these words until mats are named, whatever way in, and say no to it at home', async () => {
    for (const code of ['gymnastics', 'yoga'] as const) { const p = await COURSE_FILES[code]!();
      for (const said of ['Hop like a frog', 'They hopped twice', 'Hopscotch', 'then crabs; then frogs', 'Leap over the line', 'Run or leap', 'Clever leaps', 'Bunny hops', 'Jump like a kangaroo', 'Spring up tall']) {
        expect(gateActivity(code, said, { youngestAge: 9, equipment: ['open floor space'] }).allowed, said).toBe(false); expect(gateActivity(code, said, {}).allowed, said).toBe(false); expect(gateActivity(code, said, { youngestAge: 9, equipment: ['mats'] }).allowed, said).toBe(true); }
      for (const fine of ['Slow frog squats', 'A spring camp', 'Climb down, never leap off']) expect(gateActivity(code, fine, {}).allowed, fine).toBe(true);
      for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const s of [{}, { lacks: ['mats'] }, { equipment: ['cones'] }]) { const c = safeCourse(p, { ageBand, ...s }); expect([...c.sessionTemplates, ...c.activities].filter(x => jumps(words(x as never))).map(x => x.id)).toEqual([]); expect(c.roadmaps.filter(m => jumps(m.weeks.map(w => w.theme))).map(m => m.id)).toEqual([]); }
      expect(((p as { homeTasks?: unknown[] }).homeTasks ?? []).filter(jumps)).toEqual([]); }
  });
});
it('a song or word game with jumping says to clear the space first (review P266 on #844)', async () => {
  for (const [code, id] of [['singing', 'sn-action-songs'], ['spoken_english', 'se-action-songs']] as const) expect(JSON.stringify((await COURSE_FILES[code]!()).sessionTemplates.find(t => t.id === id)!.stages.find(s => s.kind === 'warmup')), id).toMatch(/clear, dry space.*two big steps between children/);
});
it('"Should left-handed children write differently?" is answered with a yes', async () => {
  const p = await COURSE_FILES.handwriting!(); expect(JSON.stringify(p)).toMatch(/Should left-handed children write differently\?","[a-z]+":"Yes\b/);
});
