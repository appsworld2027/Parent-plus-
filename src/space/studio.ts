// W2.4 studio rules (pure; no IO, no clock): the safety gate, plan and idea choice, the roadmap row → plan step and the
// insights rows that the plan, Try This, roadmap and insights screens show. Requirements 1.07, 11.09, 12.07, 13.05, 13.07,
// 5.05, 5.06 (docs/product/coach-v4plus/03-MODULE-SPECS.md). Engines are reached through their index.ts only.
import type { Activity, AgeBand, ExpertisePack, Level } from '../curriculum';
import type { Glance } from '../insights';
import { addActivityToPlan, buildPlan, pickTryThis, planForRoadmapSession, type IdeaHistory, type MonthRoadmap, type SessionPlan } from '../teaching';

export const PLAN_LENGTHS = [30, 45, 60, 90] as const;
export const AGE_BANDS: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
export const ageLabel = (a: AgeBand) => a === '13+' ? '13+ years' : `${a.replace('-', '–')} years`;
export type Safety = { ageBand?: AgeBand; equipment?: string[] };

// Every equipment item the pack uses, first-use order (templates, then activities): the chips the coach picks from.
export function packEquipment(pack: ExpertisePack): string[] {
  return [...new Set([...pack.sessionTemplates.flatMap(t => t.equipment), ...pack.activities.flatMap(a => a.equipment)])];
}
// The smallest equipment set any template needs (first wins on a tie): the ground-level baseline while a physical class is
// gated. Nothing that needs more than this is offered until the coach gives age and equipment (P12).
export function baseEquipment(pack: ExpertisePack): string[] {
  const t = [...pack.sessionTemplates].sort((a, b) => a.equipment.length - b.equipment.length)[0];
  return t ? [...t.equipment] : [];
}
// A physical pack is gated until BOTH an age band and at least one equipment item are known.
export const isGated = (pack: ExpertisePack, s: Safety) => pack.physical && !(s.ageBand && s.equipment && s.equipment.length);

export type StudioPlanInput = Safety & {
  pack: ExpertisePack; minutes: number; another?: number; level?: Level; idea?: Activity | null;
  batchId?: string; sessionId?: string; recentTemplateIds?: string[]; roadmapWeek?: number;
};
export type StudioPlan = { plan: SessionPlan; gated: boolean; ideaError?: string };

export function studioPlan(input: StudioPlanInput): StudioPlan {
  const { pack, idea, ...rest } = input;
  const gated = isGated(pack, input);
  const base = gated ? baseEquipment(pack) : undefined;
  const plan = buildPlan({
    pack, minutes: rest.minutes, another: rest.another, level: rest.level, recentTemplateIds: rest.recentTemplateIds, roadmapWeek: rest.roadmapWeek,
    ageBand: rest.ageBand, equipment: base ?? (rest.equipment?.length ? rest.equipment : undefined),
    ...(rest.batchId ? { batchId: rest.batchId } : {}), ...(rest.sessionId ? { sessionId: rest.sessionId } : {}),
  });
  if (!idea) return { plan, gated };
  if (gated && !idea.equipment.every(e => base!.includes(e))) return { plan, gated, ideaError: 'Add age and equipment before adding this idea.' };
  try { return { plan: addActivityToPlan(plan, idea, pack), gated }; }
  catch (e) { return { plan, gated, ideaError: e instanceof Error ? e.message : 'This idea could not be added.' }; }
}

// Try This on a physical pack: supervised ideas only (engine), and only those the gate allows.
export function tryThisPack(pack: ExpertisePack, s: Safety): ExpertisePack {
  if (!pack.physical) return pack;
  const gated = isGated(pack, s);
  const have = new Set(gated ? baseEquipment(pack) : s.equipment);
  const activities = pack.activities.filter(a => a.supervised && a.equipment.every(e => have.has(e)) && (gated || a.ageBands.includes(s.ageBand!)));
  return { ...pack, activities };
}
export type StudioIdeaInput = Safety & { pack: ExpertisePack; coachId: string; date: string; history: IdeaHistory; maxMinutes?: 5 | 10 | 20 };
export const studioIdea = (i: StudioIdeaInput): Activity | null =>
  pickTryThis({ pack: tryThisPack(i.pack, i), coachId: i.coachId, date: i.date, history: i.history, maxMinutes: i.maxMinutes, ageBand: i.ageBand });

// 13.05: a roadmap row opens its plan. planForRoadmapSession throws when the row's template is no longer in the pack
// (a newer curriculum version removed it); the screen gets "removed" instead of a crash.
export type RoadmapRowResult = { kind: 'plan'; plan: SessionPlan } | { kind: 'missing' } | { kind: 'removed'; templateId: string };
export function roadmapRowPlan(roadmap: MonthRoadmap, sessionId: string, pack: ExpertisePack): RoadmapRowResult {
  const row = roadmap.weeks.flatMap(w => w.sessions).find(s => s.sessionId === sessionId);
  if (!row) return { kind: 'missing' };
  if (!pack.sessionTemplates.some(t => t.id === row.templateId)) return { kind: 'removed', templateId: row.templateId };
  const plan = planForRoadmapSession(roadmap, sessionId, pack);
  return plan ? { kind: 'plan', plan } : { kind: 'missing' };
}
export const roadmapSessionCount = (r: MonthRoadmap) => r.weeks.reduce((n, w) => n + w.sessions.length, 0);

// 5.05: Monday-first bars with an accessible label each. 5.06: one comparison row per batch.
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export type DayBar = { day: string; short: string; count: number; label: string };
const classes = (n: number) => n === 0 ? 'no classes' : n === 1 ? '1 class' : `${n} classes`;
export function weekdayBars(glance: Glance): DayBar[] {
  return [1, 2, 3, 4, 5, 6, 0].map(d => ({ day: DAYS[d], short: DAYS[d].slice(0, 3), count: glance.perDay[d] ?? 0, label: `${DAYS[d]}: ${classes(glance.perDay[d] ?? 0)}` }));
}
export type BatchRow = { batchId: string; name: string; detail: string; often: string };
const often = (n: number) => n === 0.5 ? 'Every other week' : Number.isInteger(n) ? `${n}× a week` : `About ${n}× a week`;
export function batchComparison(glance: Glance): BatchRow[] {
  return glance.byBatch.map(b => ({ batchId: b.batchId, name: b.name, detail: `${b.days.join(', ')} · ${b.time} · ${b.minutes} min`, often: often(b.perWeek) }));
}
