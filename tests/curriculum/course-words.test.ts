// Every course has the words the V6 screens ask for (06-CONTENT-LIBRARY.md section 9): "Try at home" lines, what children gain on the public page, and tips that say which coach they suit.
import { beforeAll, describe, expect, it } from 'vitest';
import { claimError, courseErrors, PACK_MANIFESTS, pickItem, textGuardError, type AgeBand, type CoachTypeId, type ExpertisePack, type JourneyStage, type PackCode } from '../../src/curriculum';
import { dangersSaid } from '../../src/curriculum/danger';
import { GROWING, homeTaskErrors, TIP_STAGES } from '../../src/curriculum/packs/words';
import { createLibrary } from '../../src/library';
import { SUBJECTS } from '../../testing/v6/studentsBackend';
import { COURSE_FILES } from '../support/courses';

const CODES = Object.keys(COURSE_FILES) as PackCode[], BANDS: AgeBand[] = ['3-5', '6-8', '9-12', '13+'], lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' });
let packs: Record<string, ExpertisePack>;
beforeAll(async () => { packs = Object.fromEntries(await Promise.all(CODES.map(async c => [c, await COURSE_FILES[c]!()]))); });
const bandsOf = (p: ExpertisePack) => BANDS.filter(b => [...p.sessionTemplates, ...p.activities].some(x => x.ageBands.includes(b)));
const same = (list: string[]) => new Set(list.map(s => s.toLowerCase())).size === list.length;
const noNames = (line: string) => { const kids = SUBJECTS.flatMap(w => w.kids.map(k => k.split(' ')[0].toLowerCase())); for (const w of line.toLowerCase().split(/[^\p{L}]+/u)) expect(kids, line).not.toContain(w); };

it('there are 27 courses', () => expect(CODES).toHaveLength(27));

describe('Try at home', () => {
  it.each(CODES)('%s: a line for every age it teaches and every skill it looks for, and enough for a month', code => {
    const p = packs[code], tasks = p.homeTasks ?? [];
    for (const b of bandsOf(p)) {
      const mine = tasks.filter(t => t.ageBands.includes(b)); expect(mine.length, `${code} ${b}`).toBeGreaterThanOrEqual(5);
      for (const d of p.observationDimensions) expect(mine.some(t => t.skills.includes(d)), `${code} ${b}: ${d}`).toBe(true);
    }
    for (const t of tasks) for (const b of t.ageBands) expect(bandsOf(p), `${t.id} is for an age the course teaches`).toContain(b);
  });
  it.each(CODES)('%s: V6’s length, one or two plain sentences, no claim, no name, safe at home', code => {
    const p = packs[code], tasks = p.homeTasks ?? []; expect(tasks.length).toBeGreaterThan(0); expect(same(tasks.map(t => t.text))).toBe(true); expect(same(tasks.map(t => t.id))).toBe(true);
    for (const { text } of tasks) {
      expect(text.length, text).toBeGreaterThanOrEqual(20); expect(text.length, text).toBeLessThanOrEqual(62); expect(text, text).toMatch(/^["\p{Lu}].*[.]"?$/u); expect(text).not.toMatch(/!|\{/);
      expect(claimError(text), text).toBeNull(); expect(textGuardError(text), text).toBeNull(); expect(dangersSaid(text, true).map(d => d.label), text).toEqual([]); noNames(text);
    }
    expect(homeTaskErrors(p)).toEqual([]);
  });
  const V6_HOME = { drawing: 'Draw one circle and turn it into three things.', phonetics: 'Find three things at home that start with the sound A.', gymnastics: 'Hold a one-leg balance for ten seconds, near a wall.', football: 'Ten minutes of ball juggling with either foot.' };
  it.each(['drawing', 'phonetics', 'gymnastics', 'football'] as const)('%s keeps V6’s own line first', code => expect(packs[code].homeTasks![0].text).toBe(V6_HOME[code]));
  const bad = (code: PackCode, text: string, more: object = {}) => courseErrors({ ...packs[code], homeTasks: [{ id: 'x-home-1', text, ageBands: ['6-8'], skills: [packs[code].observationDimensions[0]], ...more }] } as ExpertisePack);
  it.each([
    ['gymnastics', 'Do three forward rolls on the bed.'], ['gymnastics', 'Jump from the sofa and land softly.'], ['gymnastics', 'Do a handstand against the wall.'], ['martial_arts', 'Kick at your brother and stop just before.'],
    ['martial_arts', 'Practise ten punches in front of a friend.'], ['skating', 'Skate once round the yard.'], ['skating', 'Practise one turn on your wheels.'], ['swimming', 'Practise your kicks in the bath.'], ['swimming', 'Put your face in a bucket of water.'],
    ['craft', 'Cut ten strips with scissors.'], ['craft', 'Thread a needle and sew a button.'], ['painting', 'Hold the wax near a candle.'], ['drawing', 'Climb a ladder and draw the street.'], ['maths', 'Count the steps of the stairs as you run.'],
    ['yoga', 'Stand on one leg in tree pose.'], ['music', 'Play on the hot pans on the stove.'], ['cricket', 'Bat against a hard ball in the lane.'], ['chess', 'Count ten small beads.'], ['singing', 'Hold your breath and count to twenty.'],
  ] as [PackCode, string][])('%s: "%s" is refused', (code, text) => { expect(bad(code, text)).not.toEqual([]); });
  it('a wrong shape is refused, and a course without the lines still works', () => {
    const ok = 'Draw one circle and turn it into three things.'; expect(bad('drawing', ok)).toEqual([]);
    for (const more of [{ ageBands: [] }, { ageBands: ['5'] }, { skills: ['dribbling'] }, { skills: [] }, { text: '' }, { text: 5 }, { id: 'X 1' }]) expect(bad('drawing', ok, more), JSON.stringify(more)).not.toEqual([]);
    expect(courseErrors({ ...packs.drawing, homeTasks: 'a' } as never)).not.toEqual([]); expect(courseErrors({ ...packs.drawing, homeTasks: [null] } as never)).not.toEqual([]); expect(courseErrors({ ...packs.drawing, homeTasks: undefined })).toEqual([]);
  });
});

describe('what children gain, on the public page', () => {
  it.each(CODES)('%s: four short things in V6’s length, no claim', code => {
    const line = lib.text(`profprev.gains-${code}` as 'profprev.gains-drawing'), four = line.split(' · ');
    expect(four).toHaveLength(4); expect(same(four)).toBe(true); expect(line.length, line).toBeLessThanOrEqual(66); // V6's longest is 64
    for (const g of four) { expect(g).toMatch(/^\p{Lu}[\p{L} -]+$/u); expect(g.length, g).toBeLessThanOrEqual(24); }
    expect(claimError(line)).toBeNull(); expect(textGuardError(line)).toBeNull(); expect(dangersSaid(line, true)).toEqual([]); expect(line).not.toMatch(/\b(?:talent|health|marks|results?|height|weight|IQ|smarter|genius|champion|winn?|fluent)\b/i);
  });
});

describe('tips know which coach they suit', () => {
  it.each(CODES)('%s: every tip is tagged, and each moment has at least two', code => {
    const tips = packs[code].tips ?? []; expect(same(tips.map(t => t.id))).toBe(true); expect(same(tips.map(t => t.title))).toBe(true);
    for (const t of tips) {
      expect(!!t.tags?.stages?.length || !!t.tags?.coachTypes?.length, `${t.id} has no tag`).toBe(true); expect(t.title.length, t.title).toBeLessThanOrEqual(40);
      for (const s of [t.title, t.text]) { expect(claimError(s), s).toBeNull(); expect(textGuardError(s), s).toBeNull(); noNames(s); }
    }
    for (const stages of Object.values(TIP_STAGES)) expect(tips.filter(t => stages.every(s => t.tags?.stages?.includes(s as JourneyStage))).length, `${code} ${stages}`).toBeGreaterThanOrEqual(2);
    expect(tips.filter(t => t.tags?.coachTypes?.join() === GROWING.join()).length, `${code} growing`).toBeGreaterThanOrEqual(2);
  });
  it.each(CODES)('%s: the picker gives a coach only tips that fit, and not the same one each day', code => {
    const p = packs[code], over = (stage: JourneyStage, coachType: CoachTypeId) => { const seen = new Set<string>(); for (let d = 1; d <= 28; d++) { const r = pickItem(p, 'tips', { coachId: 'coach-1', date: `2027-02-${String(d).padStart(2, '0')}`, stage, coachType }); expect(r.widened, `${code} ${stage}`).toEqual([]); seen.add(r.item!.id); } return p.tips!.filter(t => seen.has(t.id)); };
    for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as JourneyStage[]) { const got = over(s, 'independent'); expect(got.length, `stage ${s}`).toBeGreaterThanOrEqual(2); for (const t of got) expect(t.tags?.coachTypes).toBeUndefined(); }
    const grown = over(7, 'multi_batch'); expect(grown.some(t => t.tags?.coachTypes)).toBe(true); expect(grown.some(t => t.tags?.stages)).toBe(true);
  });
});

// QA-DEF-13612: 20 subjects showed one and the same title and line. V6 words four subjects; every other course has its own words in the same places and lengths.
describe('the words of a course on Today, the roadmap and the page', () => {
  const V6S = ['drawing', 'phonetics', 'gymnastics', 'football'], others = CODES.filter(c => !V6S.includes(c)), t = (key: string) => lib.text(key as 'roadmap.title-drawing');
  it.each(others)('%s: a roadmap title, its line, a headline and a line about the classes that fit, claim nothing and belong to no other course', code => {
    for (const [slot, max] of [['roadmap.title', 32], ['today.road-line', 46], ['page.headline', 50], ['page.about', 120]] as const) {
      const line = t(`${slot}-${code}`); expect(line.length, line).toBeGreaterThan(9); expect(line.length, line).toBeLessThanOrEqual(max); expect(claimError(line), line).toBeNull(); expect(textGuardError(line), line).toBeNull(); expect(dangersSaid(line, true), line).toEqual([]); noNames(line);
      expect(others.filter(c => t(`${slot}-${c}`) === line), line).toEqual([code]);
    }
    // Parents read the page as the coach's own promise, so it says what the subject teaches, never where, with how many, with which kit or how safely (P297 on #833).
    for (const line of [t(`page.headline-${code}`), t(`page.about-${code}`), t(`profprev.gains-${code}`)]) expect(line).not.toMatch(/\b(?:groups?|on land|dry[- ]land|pool|kit|helmets?|soft balls?|small (?:courts?|games)|contact|safe(?:ly)?|supervis\w*|short,? (?:calm )?lessons|each (?:learner|age|child)|young|warm-up|never)\b/i);
    expect(t(`roadmap.title-${code}`)).toMatch(/^A month of .+ awaits$/); expect(t(`today.road-line-${code}`).split(' · ')).toHaveLength(4);
  });
});

// QA-DEF-13432: a dance class drank only at its very end, or once in four hours; the sport courses had it right.
it.each(CODES.filter(c => PACK_MANIFESTS[c].physical))('%s: every lesson has its water break in the main part, and every 20 minutes in a longer class', code => {
  const dry = packs[code].sessionTemplates.filter(t => !t.stages.filter(s => s.kind === 'main').some(s => s.steps.includes('Water break after this part, and every 20 minutes in a longer class.')));
  expect(dry.map(t => t.id)).toEqual([]);
});
