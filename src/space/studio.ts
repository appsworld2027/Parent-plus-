// W2.4 studio rules (pure; no IO, no clock): the safety gate, plan and idea choice, the roadmap row → plan step and the
// insights rows that the plan, Try This, roadmap and insights screens show. Requirements 1.07, 11.09, 12.07, 13.05, 13.07,
// 5.05, 5.06 (docs/product/coach-v4plus/03-MODULE-SPECS.md). Engines are reached through their index.ts only.
import type { Activity, AgeBand, ExpertisePack, Level } from '../curriculum';
import type { Glance } from '../insights';
import { addActivityToPlan, buildPlan, chooseTemplates, pickTryThis, planForRoadmapSession, type IdeaHistory, type MonthRoadmap, type SessionPlan } from '../teaching';

export const PLAN_LENGTHS = [30, 45, 60, 90] as const;
export const AGE_BANDS: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
export const ageLabel = (a: AgeBand) => a === '13+' ? '13+ years' : `${a.replace('-', '–')} years`;
export type Safety = { ageBand?: AgeBand; equipment?: string[] };

// Every equipment item the pack uses, first-use order (templates, then activities): the chips the coach picks from.
export function packEquipment(pack: ExpertisePack): string[] {
  return [...new Set([...pack.sessionTemplates.flatMap(t => t.equipment), ...pack.activities.flatMap(a => a.equipment)])];
}
// The ground-level kit allowed before the gate (QA-452, fail closed): a fixed list, never derived from the pack, so a pack
// whose smallest kit is apparatus cannot leak it. L7 will export the canonical constant next to gateActivity; switch then.
export const GROUND_LEVEL: readonly string[] = ['open floor space', 'mats'];
export function baseEquipment(_pack: ExpertisePack): string[] { return [...GROUND_LEVEL]; }
// A physical pack is gated until BOTH an age band and at least one equipment item are known.
export const isGated = (pack: ExpertisePack, s: Safety) => pack.physical && !(s.ageBand && s.equipment && s.equipment.length);

// Fail closed in the studio (QA-452): every physical template or idea is re-checked here, whatever the W1 engine's
// refine() fell back to. Equipment: within the base set while gated, else within what the coach has. Age: the coach's
// band when given; before that, only content made for every age band the pack serves (ground level for all, no 6+ work).
const packBands = (pack: ExpertisePack) => [...new Set([...pack.sessionTemplates, ...pack.activities].flatMap(x => x.ageBands))];
const have = (pack: ExpertisePack, s: Safety) => isGated(pack, s) ? baseEquipment(pack) : (s.equipment ?? []);
function fitsSafety(pack: ExpertisePack, s: Safety, item: { ageBands: AgeBand[]; equipment: string[] }): boolean {
  if (!pack.physical) return true;
  const kit = have(pack, s);
  const age = s.ageBand ? item.ageBands.includes(s.ageBand) : packBands(pack).every(b => item.ageBands.includes(b));
  return age && item.equipment.every(e => kit.includes(e));
}
export const ideaFits = (pack: ExpertisePack, s: Safety, idea: Activity) => !pack.physical || (idea.supervised && fitsSafety(pack, s, idea));
export const NO_SAFE_PLAN = 'No plan fits this age group and equipment yet. Add the equipment you have or choose another age group.';
export const IDEA_MISFIT = 'This idea does not fit this age group or equipment, so it is not in the plan.';

export type StudioPlanInput = Safety & {
  pack: ExpertisePack; minutes: number; another?: number; level?: Level; idea?: Activity | null;
  batchId?: string; sessionId?: string; recentTemplateIds?: string[]; roadmapWeek?: number;
};
// plan is null only when no template of a physical pack is safe for the given age and equipment.
export type StudioPlan = { plan: SessionPlan | null; gated: boolean; usable: boolean; blockedReason?: string; ideaError?: string };

export function studioPlan(input: StudioPlanInput): StudioPlan {
  const { pack, idea, ...rest } = input;
  const gated = isGated(pack, input);
  const ids = { ...(rest.batchId ? { batchId: rest.batchId } : {}), ...(rest.sessionId ? { sessionId: rest.sessionId } : {}) };
  const common = { pack, minutes: rest.minutes, level: rest.level, recentTemplateIds: rest.recentTemplateIds, roadmapWeek: rest.roadmapWeek, ageBand: rest.ageBand, ...ids };
  let plan: SessionPlan;
  if (!pack.physical) plan = buildPlan({ ...common, another: rest.another, equipment: rest.equipment?.length ? rest.equipment : undefined });
  else {
    const ranked = chooseTemplates({ ...common, equipment: have(pack, input) }).filter(t => fitsSafety(pack, input, t));
    const safe = ranked.length ? ranked : pack.sessionTemplates.filter(t => fitsSafety(pack, input, t));
    if (!safe.length) return { plan: null, gated, usable: false, blockedReason: NO_SAFE_PLAN, ...(idea ? { ideaError: IDEA_MISFIT } : {}) };
    const n = Math.trunc(rest.another ?? 0) || 0;
    // G+1 (lane L4): the engine re-checks the chosen template against the coach's age group and kit.
    plan = buildPlan({ ...common, equipment: input.equipment, templateId: safe[((n % safe.length) + safe.length) % safe.length].id });
    // "Have these ready" names only equipment the coach confirmed; other materials (paper, music) stay.
    const kit = packEquipment(pack), mine = input.equipment ?? [];
    plan = { ...plan, materials: plan.materials.filter(m => !kit.includes(m) || mine.includes(m)) };
  }
  const usable = !gated;
  if (!idea) return { plan, gated, usable };
  if (!ideaFits(pack, input, idea)) return { plan, gated, usable, ideaError: pack.activities.some(a => a.id === idea.id) ? IDEA_MISFIT : 'This idea belongs to another pack.' };
  try { return { plan: addActivityToPlan(plan, idea, pack), gated, usable }; }
  catch (e) { return { plan, gated, usable, ideaError: e instanceof Error ? e.message : 'This idea could not be added.' }; }
}

// Try This on a physical pack: supervised ideas only, and only those the gate allows (same rule as plans).
export function tryThisPack(pack: ExpertisePack, s: Safety): ExpertisePack {
  if (!pack.physical) return pack;
  return { ...pack, activities: pack.activities.filter(a => ideaFits(pack, s, a)) };
}
export type StudioIdeaInput = Safety & { pack: ExpertisePack; coachId: string; date: string; history: IdeaHistory; maxMinutes?: 5 | 10 | 20 };
export const studioIdea = (i: StudioIdeaInput): Activity | null =>
  pickTryThis({ pack: tryThisPack(i.pack, i), coachId: i.coachId, date: i.date, history: i.history, maxMinutes: i.maxMinutes, ageBand: i.ageBand });

// 13.05: a roadmap row opens its plan. planForRoadmapSession throws when the row's template is no longer in the pack
// (a newer curriculum version removed it); the screen gets "removed" instead of a crash.
// A physical row whose plan does not fit the group's age and equipment is "unsafe" (QA-452): never opened from the roadmap.
export type RoadmapRowResult = { kind: 'plan'; plan: SessionPlan } | { kind: 'missing' } | { kind: 'removed'; templateId: string } | { kind: 'unsafe'; templateId: string };
export function roadmapRowPlan(roadmap: MonthRoadmap, sessionId: string, pack: ExpertisePack, safety: Safety = {}): RoadmapRowResult {
  const row = roadmap.weeks.flatMap(w => w.sessions).find(s => s.sessionId === sessionId);
  if (!row) return { kind: 'missing' };
  const t = pack.sessionTemplates.find(x => x.id === row.templateId);
  if (!t) return { kind: 'removed', templateId: row.templateId };
  if (!fitsSafety(pack, safety, t)) return { kind: 'unsafe', templateId: row.templateId };
  const plan = planForRoadmapSession(roadmap, sessionId, pack, { ageBand: safety.ageBand, equipment: safety.equipment });
  return plan ? { kind: 'plan', plan } : { kind: 'missing' };
}
// "Reuse for my other batches": only batches teaching the same pack whose own age and equipment fit the plan.
export type ReuseTarget = Safety & { id: string; pack?: ExpertisePack };
export function reuseTargets(plan: SessionPlan, pack: ExpertisePack, targets: ReuseTarget[]): string[] {
  const t = pack.sessionTemplates.find(x => x.id === plan.templateId);
  if (!t) return [];
  return targets.filter(x => (x.pack ?? pack).code === plan.pack && fitsSafety(pack, x, t)).map(x => x.id);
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
