// Course library, arts, language and school lane (docs/product/coach-v6/06-CONTENT-LIBRARY.md section 9): every course in this
// lane is deep enough to teach from, serves each of its ages with a month plan, repeats nothing, and is safe and original.
import { describe, expect, it } from 'vitest';
import { claimError, courseErrors, loadPackResult, type AgeBand, type ExpertisePack, type PackCode } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';

const COURSES: Record<string, AgeBand[]> = {
  painting: ['3-5', '6-8', '9-12', '13+'], craft: ['3-5', '6-8', '9-12', '13+'], calligraphy: ['6-8', '9-12', '13+'], sketching: ['6-8', '9-12', '13+'],
  spoken_english: ['3-5', '6-8', '9-12', '13+'], hindi: ['3-5', '6-8', '9-12', '13+'], singing: ['3-5', '6-8', '9-12', '13+'],
  drawing: ['3-5', '6-8', '9-12', '13+'], phonetics: ['3-5', '6-8', '9-12', '13+'], storytelling: ['3-5', '6-8', '9-12', '13+'], music: ['3-5', '6-8', '9-12', '13+'],
  chess: ['3-5', '6-8', '9-12', '13+'], maths: ['3-5', '6-8', '9-12', '13+'], handwriting: ['3-5', '6-8', '9-12', '13+'], tuition: ['6-8', '9-12', '13+'], dance: ['3-5', '6-8', '9-12', '13+'],
};
const load = async (code: string) => ({ pack: await PACK_LOADERS[code as PackCode]!() as ExpertisePack });
const strings = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => k === 'tags' ? [] : strings(x)) : [];
const words = (s: string) => new Set(s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]{3,}/gu) ?? []);
const overlap = (a: Set<string>, b: Set<string>) => { const both = [...a].filter(x => b.has(x)).length; return both / Math.max(1, a.size + b.size - both); };
const PROMISE = /\b(will|guarantee\w*|ensur\w+|boost\w*|improv\w+|proven|champion\w*|topper|make your child|results?|score[sd]?|rank\w*|smarter|better than)\b/i;
const SHARP = /\b(scissors|needle|cutter|blade|knife|iron\b|candle|nib|toothpick|safety pin|drawing pin|beads?\b|beans\b|stapler)/i;

describe.each(Object.entries(COURSES))('course %s', (code, ages) => {
  it('is fit to show, and the phone loads this course and not the general one', async () => {
    const { pack } = await load(code);
    expect(courseErrors(pack)).toEqual([]);
    const r = await loadPackResult(code); expect([r.pack.code, r.fellBack, r.errors]).toEqual([code, null, []]);
  });
  it('has at least 8 lesson plans, 20 activities, 4 to 6 things to observe', async () => {
    const { pack } = await load(code);
    expect(pack.sessionTemplates.length).toBeGreaterThanOrEqual(8); expect(pack.activities.length).toBeGreaterThanOrEqual(20);
    expect(pack.observationDimensions.length).toBeGreaterThanOrEqual(4); expect(pack.observationDimensions.length).toBeLessThanOrEqual(6);
  });
  it('gives each age it serves lessons, activities and a month plan with a lesson of that age every week, and no other age', async () => {
    const { pack } = await load(code), byId = new Map(pack.sessionTemplates.map(t => [t.id, t]));
    expect([...new Set([...pack.sessionTemplates, ...pack.activities, ...pack.roadmaps].flatMap(x => x.ageBands))].sort()).toEqual([...ages].sort());
    for (const a of ages) {
      expect(pack.sessionTemplates.filter(t => t.ageBands.includes(a)).length, `${a} lessons`).toBeGreaterThanOrEqual(4);
      expect(pack.activities.filter(t => t.ageBands.includes(a)).length, `${a} activities`).toBeGreaterThanOrEqual(6);
      const months = pack.roadmaps.filter(r => r.ageBands.includes(a));
      expect(months.length, `${a} month plans`).toBeGreaterThanOrEqual(1);
      for (const r of months) expect(new Set(r.weeks.flatMap(w => w.templateIds.filter(id => byId.get(id)!.ageBands.includes(a)))).size, `${r.id} ${a}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('uses every lesson plan in at least one month plan', async () => {
    const { pack } = await load(code), used = new Set(pack.roadmaps.flatMap(r => r.weeks.flatMap(w => w.templateIds)));
    expect(pack.sessionTemplates.map(t => t.id).filter(id => !used.has(id))).toEqual([]);
  });
  it('repeats nothing: titles differ and no two items share most of their words', async () => {
    const { pack } = await load(code);
    for (const list of [pack.sessionTemplates.map(t => ({ id: t.id, title: t.title, text: strings(t.stages).join(' ') })), pack.activities.map(a => ({ id: a.id, title: a.title, text: [a.objective, ...a.steps].join(' ') }))]) {
      expect(new Set(list.map(x => x.title.toLowerCase())).size).toBe(list.length);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) expect(overlap(words(list[i].text), words(list[j].text)), `${list[i].id} and ${list[j].id}`).toBeLessThan(0.5);
    }
  });
  it('keeps titles short enough for V6, and gives every item an easier and a harder version', async () => {
    const { pack } = await load(code);
    for (const t of pack.sessionTemplates) {
      expect(t.title.length, t.title).toBeLessThanOrEqual(34);
      const steps = t.stages.flatMap(s => s.steps);
      expect(steps.some(s => s.startsWith('Easier: ')), `${t.id} easier`).toBe(true); expect(steps.some(s => s.startsWith('Harder: ')), `${t.id} harder`).toBe(true);
    }
    for (const a of pack.activities) { expect(a.title.length, a.title).toBeLessThanOrEqual(30); expect(a.easier.length).toBeGreaterThan(5); expect(a.harder.length).toBeGreaterThan(5); }
    for (const w of pack.roadmaps.flatMap(r => r.weeks)) expect(w.theme.length, w.theme).toBeLessThanOrEqual(40);
  });
  it('has feedback words for exactly the things it observes, answers for parents, tips and growth ideas that fit their place', async () => {
    const { pack } = await load(code);
    expect(pack.feedbackWords!.map(f => f.dimension).sort()).toEqual([...pack.observationDimensions].sort());
    for (const w of pack.feedbackWords!) { expect(w.words).toHaveLength(3); for (const s of w.words) expect(s.length, s).toBeLessThanOrEqual(60); }
    expect(pack.parentQuestions!.length).toBeGreaterThanOrEqual(4); expect(pack.tips!.length).toBeGreaterThanOrEqual(3); expect(pack.growthIdeas!.length).toBeGreaterThanOrEqual(3);
    for (const x of pack.parentQuestions!) { expect(x.title.endsWith('?')).toBe(true); expect(x.text.length, x.text).toBeLessThanOrEqual(240); }
    for (const x of [...pack.tips!, ...pack.growthIdeas!]) { expect(x.title.length, x.title).toBeLessThanOrEqual(40); expect(x.text.length, x.text).toBeLessThanOrEqual(130); }
    for (const x of pack.growthIdeas!) expect(claimError(`${x.title}. ${x.text}`), x.id).toBeNull();
  });
  it('has something of its own for each specialisation it names', async () => {
    const { pack } = await load(code), items = [...pack.sessionTemplates, ...pack.activities];
    for (const label of Object.keys(pack.specialisations)) expect(items.filter(x => x.tags?.specialisations?.includes(label)).length, label).toBeGreaterThanOrEqual(1);
  });
  it('tells the coach what to do: at least two steps in every idea (QA Q280C-CNT)', async () => {
    const { pack } = await load(code);
    expect(pack.activities.filter(a => a.steps.length < 2).map(a => a.id)).toEqual([]);
  });
  it('nothing a child of 3 to 5 could swallow, unless the words say an adult watches (QA Q280C-SAF-09)', async () => {
    const { pack } = await load(code);
    const SMALL = /\b(coins?|beads?|buttons?|beans?|counters?|marbles?|pebbles?|tokens?|dice|small (?:objects?|toys?|things?|stones?))\b/i, WATCH = /\b(coach|adult)\b/i;
    const real = (x: { id: string }) => !['st-a-folk-retell', 'st-a-hot-seat', 'st-character-expression'].includes(x.id); // a crow's pebbles and button are in the story, not in the room
    for (const a of pack.activities.filter(real)) if (a.ageBands.includes('3-5') && SMALL.test(strings(a).join(' '))) expect([...a.preparation, ...a.steps].join(' '), a.id).toMatch(WATCH);
    for (const t of pack.sessionTemplates.filter(real)) if (t.ageBands.includes('3-5') && SMALL.test(strings(t).join(' '))) expect(strings(t.stages).join(' '), t.id).toMatch(WATCH);
  });
  it('promises nothing and compares no child; sharp or small things are supervised', async () => {
    const { pack } = await load(code);
    const { keywords: _k, specialisations: _s, review: _r, ...shown } = pack;
    for (const s of strings(shown)) expect(s, s).not.toMatch(PROMISE);
    for (const a of pack.activities) if (SHARP.test([...a.preparation, ...a.steps, ...a.equipment].join(' '))) expect(a.supervised, a.id).toBe(true);
    for (const t of pack.sessionTemplates) if (SHARP.test([...t.materials, ...strings(t.stages)].join(' '))) expect(strings(t.stages).join(' '), t.id).toMatch(/\b(coach|adult)\b/i);
  });
});

describe('the general course', () => {
  it('serves every age with lessons, ideas, feedback words and a month plan, and names no subject', async () => {
    const { pack } = await load('general');
    expect(courseErrors(pack)).toEqual([]); expect(pack.sessionTemplates.length).toBeGreaterThanOrEqual(8); expect(pack.activities.length).toBeGreaterThanOrEqual(12);
    for (const a of ['3-5', '6-8', '9-12', '13+'] as AgeBand[]) for (const list of [pack.sessionTemplates, pack.activities, pack.roadmaps]) expect(list.some(x => x.ageBands.includes(a))).toBe(true);
    for (const s of strings(pack)) expect(s, s).not.toMatch(/\b(paint\w*|crayons?|brush|singing|singer|songs?|dance|chess|maths|yoga|football|cricket|swim\w*|skat\w*|English|Hindi|phonics|ball)\b/i);
    for (const s of strings(pack)) expect(s, s).not.toMatch(PROMISE);
    expect(pack.feedbackWords!.map(f => f.dimension).sort()).toEqual([...pack.observationDimensions].sort());
  });
});

describe('courses stay apart', () => {
  it('no two courses share an item id, a lesson title or an activity title', async () => {
    const seen = new Map<string, string>();
    for (const code of [...Object.keys(COURSES), 'general']) {
      const { pack } = await load(code);
      for (const key of [...pack.sessionTemplates, ...pack.activities, ...pack.roadmaps].map(x => x.id)) { expect(seen.get(key), key).toBeUndefined(); seen.set(key, code); }
      for (const x of new Set([...pack.sessionTemplates, ...pack.activities].map(x => `title:${x.title.toLowerCase()}`))) { expect(seen.get(x), `${x} in ${code} and ${seen.get(x)}`).toBeUndefined(); seen.set(x, code); }
    }
  });
});
