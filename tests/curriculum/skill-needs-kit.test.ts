// Safety fault found 24 Dec 2026 (P289, P125): rolls, landings, kicks and breakfalls were offered to a class although nobody had said there are mats.
// Every way a lesson, an idea or a plan can reach a coach is walked here: a skill that needs kit waits until the coach has NAMED that kit and the age is known.
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, gateActivity, PACK_LOADERS, pickItem, pickLesson, safeCourse, type AgeBand, type ExpertisePack } from '../../src/curriculum';
import { buildPlan, buildRoadmap, chooseTemplates, pickTryThis, safePlan } from '../../src/teaching';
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
let sport: ExpertisePack[]; beforeAll(async () => { sport = (await Promise.all(ALL_PACK_CODES.map(c => PACK_LOADERS[c]!()))).filter(p => p.physical); });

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
  it('is never basic kit; mats are not either wherever a skill of that sport needs them', () => {
    for (const p of sport) for (const k of p.basicKit ?? []) { expect(k, p.code).not.toMatch(/skates|helmet|guard|pads|gloves|spotter|adult|trampoline|beam|chair|wall|pool/i); if (['gymnastics', 'martial_arts', 'yoga', 'skating', 'dance'].includes(p.code)) expect(k, p.code).not.toMatch(/\bmats?\b/i); }
  });
  it('and naming the mats opens the lessons again', () => {
    for (const [code, id] of [['gymnastics', 'gy-rolls'], ['gymnastics', 'gy-jumps'], ['martial_arts', 'mr-breakfall'], ['martial_arts', 'mr-kicks']]) {
      const p = sport.find(x => x.code === code)!, ids = safeCourse(p, { ageBand: '6-8', equipment: ['mats', 'cones'] }).sessionTemplates.map(t => t.id); expect(ids).toContain(id);
      expect(buildPlan({ pack: p, minutes: 45, templateId: id, ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'] }).templateId).toBe(id);
    }
  });
});
