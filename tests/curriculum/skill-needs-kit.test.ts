// Safety fault found 24 Dec 2026 (P289, P125): rolls, landings, kicks and breakfalls were offered to a class although nobody had said there are mats.
// Every way a lesson, an idea or a plan can reach a coach is walked here: a skill that needs kit waits until the coach has NAMED that kit and the age is known.
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, gateActivity, PACK_LOADERS, pickItem, pickLesson, planFits, safeCourse, waitsFor, type AgeBand, type ExpertisePack } from '../../src/curriculum';
import { COURSE_FILES } from '../support/courses';
import { addActivityToPlan, buildPlan, buildRoadmap, editStage, chooseTemplates, pickTryThis, safePlan } from '../../src/teaching';
import { todaySafePack } from '../../src/experience';
import { trialConcept } from '../../src/possibilities';
import { roadmapRowPlan, studioIdea, studioPlan, tryThisPack } from '../../src/space';
import { NOW, TZ, weekly } from '../v4plus/fixtures';

type Item = ExpertisePack['sessionTemplates'][number] | ExpertisePack['activities'][number];
type Facts = { ageBand?: AgeBand; equipment?: string[] };
const YOUNGEST: Record<AgeBand, number> = { '3-5': 3, '6-8': 6, '9-12': 9, '13+': 13 };
const words = (x: object) => Object.entries(x).filter(([k]) => ['title', 'objective', 'stages', 'preparation', 'steps', 'easier', 'harder'].includes(k)).map(([, v]) => JSON.stringify(v)).join(' ');
const DAYS = Array.from({ length: 14 }, (_, i) => `2026-12-${10 + i}`);
const KITS: (string[] | undefined)[] = [undefined, [], ['open floor space'], ['cones'], ['open floor space', 'cones']];
let sport: ExpertisePack[]; beforeAll(async () => { sport = (await Promise.all(ALL_PACK_CODES.map(c => COURSE_FILES[c]!()))).filter(p => p.physical); });

const WAYS: Record<string, (p: ExpertisePack, s: Facts) => (Item | undefined | null)[]> = {
  'the course for a class (safeCourse)': (p, s) => { const c = safeCourse(p, s); return [...c.sessionTemplates, ...c.activities]; },
  'its months': (p, s) => safeCourse(p, s).roadmaps.flatMap(r => r.weeks.flatMap(w => w.templateIds.map(id => p.sessionTemplates.find(t => t.id === id)))),
  'the next lesson (pickLesson)': (p, s) => [1, 2, 3, 4].map(week => pickLesson(p, { coachId: 'c', date: DAYS[0], ...s, week }).item),
  'the idea of the day (pickItem)': (p, s) => DAYS.map(date => pickItem(p, 'activities', { coachId: 'c', date, ...s }).item),
  'the planner': (p, s) => { const plan = safePlan({ pack: p, minutes: 45, ...s }).plan; return [...chooseTemplates({ pack: p, ...s }), p.sessionTemplates.find(t => t.id === plan?.templateId)]; },
  'Try this': (p, s) => DAYS.map(date => p.activities.find(a => a.id === pickTryThis({ pack: p, coachId: 'c', date, history: [], ...s })?.id)),
  'the studios': (p, s) => [...[0, 1, 2, 3, 4, 5].map(another => p.sessionTemplates.find(t => t.id === studioPlan({ pack: p, minutes: 45, another, ...s }).plan?.templateId)), ...tryThisPack(p, s).activities,
    p.activities.find(a => a.id === studioIdea({ pack: p, coachId: 'c', date: DAYS[0], history: [], ...s })?.id)],
  'Today and the V6 lesson screens': (p, s) => [todaySafePack(p, s), todaySafePack(p)].flatMap(c => [...c.sessionTemplates, ...c.activities]),
  'the trial class': (p, s) => { const c = trialConcept(p, s); return [c.available && 'templateId' in c ? p.sessionTemplates.find(t => t.id === c.templateId) : null]; },
  'a row of the month': (p, s) => { if (!s.ageBand) return []; const r = buildRoadmap({ pack: p, batchId: 'g', sessions: weekly('g', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: s.ageBand });
    return r.weeks.flatMap(w => w.sessions).map(x => { const k = roadmapRowPlan(r, x.sessionId, p, s); return k.kind === 'plan' ? p.sessionTemplates.find(t => t.id === k.plan.templateId) : null; }); },
  'a plan asked for by name, as a saved or reused plan is': (p, s) => p.sessionTemplates.map(t => { try { return buildPlan({ pack: p, minutes: 45, templateId: t.id, ...s }) && t; } catch { return null; } }),
};

describe.each(Object.keys(WAYS))('%s', way => {
  it('offers no skill whose mats, helmet or helper nobody has named', () => {
    const wrong = new Set<string>();
    for (const p of sport) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const equipment of KITS) {
      const has = [...(equipment ?? []), ...(p.basicKit ?? []).filter(k => !/\bmats?\b/i.test(k))]; // mats count only when named, whatever a course calls basic
      for (const x of WAYS[way](p, { ageBand, equipment })) if (x) {
        // Not known counts as the youngest the item is for. Basic kit (a soft ball, a racket) may be taken for granted; what protects a child may not (below).
        const g = gateActivity(p.code, words(x), { youngestAge: ageBand ? YOUNGEST[ageBand] : Math.min(...x.ageBands.map(b => YOUNGEST[b])), equipment: has });
        if (!g.allowed) wrong.add(`${x.id} (${ageBand ?? 'age unknown'}; ${equipment?.join(', ') || 'no kit named'}): ${g.rules.join(', ')}`);
      }
    }
    expect([...wrong]).toEqual([]);
  });
});

describe('what keeps a child safe', () => {
  // P266 on #818: "Side and slap" is a breakfall drill, though no word of it says so. An item that itself asks for thick mats waits until the mats are named.
  it('an item whose own words ask for thick mats waits for them, whatever the skill is called', () => {
    const wrong = new Set<string>();
    for (const p of sport) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const equipment of KITS) { const c = safeCourse(p, { ageBand, equipment });
      for (const x of [...c.sessionTemplates, ...c.activities]) if (/thick mats|slap the mat/i.test(words(x))) wrong.add(x.id); }
    expect([...wrong]).toEqual([]);
    const m = sport.find(p => p.code === 'martial_arts')!; expect(safeCourse(m, { ageBand: '6-8', equipment: ['thick mats'], taught: ['mr-breakfall'] }).activities.map(a => a.id)).toContain('mr-a-side-slap');
  });
  it('is never basic kit; mats are not either wherever a skill of that sport needs them', () => {
    for (const p of sport) for (const k of p.basicKit ?? []) { expect(k, p.code).not.toMatch(/skates|helmet|guard|pads|gloves|spotter|adult|trampoline|beam|chair|wall|pool/i); if (['gymnastics', 'martial_arts', 'yoga', 'skating', 'dance'].includes(p.code)) expect(k, p.code).not.toMatch(/\bmats?\b/i); }
  });
  it('and naming the mats opens the lessons again', () => {
    for (const [code, id] of [['gymnastics', 'gy-rolls'], ['gymnastics', 'gy-jumps'], ['martial_arts', 'mr-breakfall'], ['martial_arts', 'mr-kicks']]) {
      const mats = id === 'mr-breakfall' ? 'thick mats' : 'mats', p = sport.find(x => x.code === code)!, ids = safeCourse(p, { ageBand: '6-8', equipment: [mats, 'cones'] }).sessionTemplates.map(t => t.id); expect(ids).toContain(id);
      expect(buildPlan({ pack: p, minutes: 45, templateId: id, ageBand: '6-8', equipment: ['open floor space', mats, 'cones'] }).templateId).toBe(id);
    }
  });
});

// P125 and two reviewers of #790: a coach who answered "no mats" was still given lessons and ideas that list mats.
describe('the coach said the class does not have it', () => {
  const NO: [string, RegExp][] = [['mats', /\bmats?\b/i], ['Yoga mat', /\bmats?\b/i], ['cones', /^cones$/i]];
  it.each(NO)('no %s: no lesson, idea or month asks for it, basic kit or not', (item, asks) => {
    const wrong = new Set<string>();
    for (const p of sport) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const equipment of [undefined, [], ['open floor space'], [item]]) {
      const s = { ageBand, equipment, lacks: [item] }, c = safeCourse(p, s), shown = [...c.sessionTemplates, ...c.activities, ...[1, 2, 3, 4].map(week => pickLesson(p, { coachId: 'c', date: DAYS[0], ...s, week }).item), ...DAYS.map(date => pickItem(p, 'activities', { coachId: 'c', date, ...s }).item),
        ...c.roadmaps.flatMap(r => r.weeks.flatMap(w => w.templateIds.map(id => p.sessionTemplates.find(t => t.id === id))))];
      for (const x of shown) if (x?.equipment.some(e => asks.test(e))) wrong.add(`${x.id} (${ageBand ?? 'age unknown'}; ${equipment})`);
    }
    expect([...wrong]).toEqual([]);
  });
  it('the five the reviewers found', () => {
    const [g, y] = ['gymnastics', 'yoga'].map(code => sport.find(p => p.code === code)!), all = (p: ExpertisePack, s: object) => { const c = safeCourse(p, s); return [...c.sessionTemplates, ...c.activities].map(x => x.id); };
    for (const ageBand of ['3-5', '6-8', '9-12', '13+'] as const) for (const id of ['gy-animal-play', 'gy-a-tuck', 'gy-a-plank', 'gy-a-balance', 'yo-partner']) expect(all(id.startsWith('gy') ? g : y, { ageBand, lacks: ['mats'] })).not.toContain(id);
  });
  it('gymnastics, martial arts and yoga still have a lesson for every age without mats', () => {
    for (const code of ['gymnastics', 'martial_arts', 'yoga']) { const p = sport.find(x => x.code === code)!; for (const ageBand of new Set(p.sessionTemplates.flatMap(t => t.ageBands))) expect(safeCourse(p, { ageBand, lacks: ['mats'] }).sessionTemplates.length, `${code} ${ageBand}`).toBeGreaterThan(0); }
  });
});

describe('a saved plan that is opened again (planFits)', () => {
  const plan = (p: ExpertisePack, id: string) => buildPlan({ pack: { ...p, physical: false }, minutes: 45, templateId: id });
  it('is shown only when the class may have its lesson now', () => {
    for (const p of sport) for (const t of p.sessionTemplates) for (const ageBand of ['3-5', '6-8', '9-12', '13+'] as const) for (const kit of [{}, { lacks: ['mats'] }, { equipment: ['mats', 'cones'] }, { equipment: t.equipment }]) {
      const s = { ageBand, ...kit, taught: p.sessionTemplates.map(x => x.id) /* everything before it was held (QA-DEF-14018); what is above beginner waits for the level */ }; expect(planFits(p, plan(p, t.id), s), `${t.id} ${JSON.stringify(s)}`).toBe(safeCourse(p, s).sessionTemplates.some(x => x.id === t.id) && !waitsFor(p, t, s.taught));
    }
  });
  it('an idea added to it, a step the coach wrote into it and a lesson the course no longer has are checked too', () => {
    const p = sport.find(x => x.code === 'gymnastics')!, floor = safeCourse(p, { ageBand: '6-8', lacks: ['mats'] }).sessionTemplates[0], base = plan(p, floor.id), s = { ageBand: '6-8' as const, lacks: ['mats'] }, tuck = p.activities.find(a => a.id === 'gy-a-tuck')!;
    expect(planFits(p, base, s)).toBe(true);
    expect(planFits(p, addActivityToPlan(base, tuck, p), s)).toBe(false);
    const roll = editStage(base, 1, { steps: ['Forward roll, one child at a time'] }); expect(planFits(p, roll, s)).toBe(false); expect(planFits(p, roll, { ageBand: '6-8', equipment: ['mats', ...floor.equipment] })).toBe(true);
    expect(planFits(p, { ...base, templateId: 'gone', materials: ['mats'] }, s)).toBe(false); expect(planFits(p, { ...base, templateId: 'gone' }, s)).toBe(true);
    expect(planFits(p, { ...base, pack: 'yoga' }, s)).toBe(false);
  });
  it('outside movement nothing is held back', async () => { const d = await PACK_LOADERS.drawing!(); expect(planFits(d, buildPlan({ pack: d, minutes: 45 }), {})).toBe(true); });
});

// P280 and P266 on #818.
describe('gymnastics before anybody has named mats', () => {
  it('no way in jumps or hops, or says to put mats down first', () => {
    const g = sport.find(p => p.code === 'gymnastics')!, wrong = new Set<string>();
    for (const [way, of] of Object.entries(WAYS)) for (const ageBand of [undefined, '3-5', '6-8', '9-12'] as (AgeBand | undefined)[]) for (const equipment of [undefined, [], ['open floor space'], ['cones']])
      for (const x of of(g, { ageBand, equipment })) if (x && /\bjump|\bhop|mats down first/i.test(words(x))) wrong.add(`${way}: ${x.id}`);
    expect([...wrong]).toEqual([]);
  });
  it('and they are there once the mats are named', () => { const g = sport.find(p => p.code === 'gymnastics')!; for (const [ageBand, ids] of [['3-5', ['gy-animal-play', 'gy-a-tuck']], ['6-8', ['gy-jumps', 'gy-a-plank', 'gy-a-tuck']]] as const) { const c = safeCourse(g, { ageBand, equipment: ['mats', 'cones'] }), all = [...c.sessionTemplates, ...c.activities].map(x => x.id); for (const id of ids) expect(all).toContain(id); } });
});
describe('one lesson without mats does not take the others away (Today and the V6 lesson screens)', () => {
  it('yoga keeps its gentle lessons and ideas', () => {
    const c = todaySafePack(sport.find(p => p.code === 'yoga')!); expect(c.sessionTemplates.map(t => t.id)).toEqual(expect.arrayContaining(['yo-seated-shapes', 'yo-feelings', 'yo-tall-still'])); expect(c.activities.length).toBeGreaterThan(5);
  });
  it('a lesson needs enough to do: the main part of each yoga lesson without mats has several things in it', () => {
    for (const t of sport.find(p => p.code === 'yoga')!.sessionTemplates.filter(t => !t.equipment.some(e => /mat/.test(e)))) { expect(t.stages.find(s => s.kind === 'main')!.steps.length).toBeGreaterThanOrEqual(8); expect(t.stages.find(s => s.kind === 'explore')!.steps.length).toBeGreaterThanOrEqual(4); }
  });
});
