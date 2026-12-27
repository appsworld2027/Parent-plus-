// W2.4 studio rules (pure; no IO, no clock): the safety gate, plan and idea choice, the roadmap row → plan step and the
// insights rows that the plan, Try This, roadmap and insights screens show. Requirements 1.07, 11.09, 12.07, 13.05, 13.07,
// 5.05, 5.06 (docs/product/coach-v4plus/03-MODULE-SPECS.md). Engines are reached through their index.ts only.
import type { Activity, AgeBand, ExpertisePack, Level } from '../curriculum';
import type { Glance } from '../insights';
import { nationalHoliday } from '../classes/nationalHolidays';
import {
  addActivityToPlan, buildPlan, chooseTemplates, fitsGate, isGated as engineIsGated, pickTryThis, planForRoadmapSession, SAFE_PRE_KIT, superviseReason,
  type IdeaHistory, type MonthRoadmap, type SessionPlan,
} from '../teaching';

export const PLAN_LENGTHS = [30, 45, 60, 90] as const;
export const AGE_BANDS: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
export const ageLabel = (a: AgeBand) => a === '13+' ? '13+ years' : `${a.replace('-', '–')} years`;
export type Safety = { ageBand?: AgeBand; equipment?: string[] };

// Every equipment item the pack uses, first-use order (templates, then activities): the chips the coach picks from.
export function packEquipment(pack: ExpertisePack): string[] {
  if (!pack.physical) return []; // these chips are for movement only; since QA-DEF-13464 the other courses list what they need as well
  return [...new Set([...pack.sessionTemplates.flatMap(t => t.equipment), ...pack.activities.flatMap(a => a.equipment)])];
}
// G+1 B1: the studios use the engine's ONE gate (src/teaching fitsGate / isGated, lane L4 #457): strictest wins, and while
// gated the kit is the ground-level kit INTERSECTED with what the coach stated. No second rule lives here.
export const GROUND_LEVEL: readonly string[] = SAFE_PRE_KIT;
export function baseEquipment(_pack: ExpertisePack): string[] { return [...SAFE_PRE_KIT]; }
export const isGated = (pack: ExpertisePack, s: Safety) => engineIsGated(pack, s);
const fits = (pack: ExpertisePack, s: Safety, item: { ageBands: AgeBand[]; equipment: string[] }) => fitsGate(pack, s, item);
export const ideaFits = (pack: ExpertisePack, s: Safety, idea: Activity) => !pack.physical || (idea.supervised && fits(pack, s, idea));
export const NO_SAFE_PLAN = 'No plan fits this age group and equipment yet. Add the equipment you have or choose another age group.';
export const IDEA_MISFIT = 'This idea does not fit this age group or equipment, so it is not in the plan.';
const reasonOf = (e: unknown, pack: ExpertisePack, s: Safety) => (e instanceof Error && e.message) || superviseReason(pack, s) || NO_SAFE_PLAN;

export type StudioPlanInput = Safety & {
  pack: ExpertisePack; minutes: number; another?: number; level?: Level; idea?: Activity | null;
  batchId?: string; sessionId?: string; recentTemplateIds?: string[]; roadmapWeek?: number;
  // 11.12: the template the continuity engine suggests; used for the FIRST suggestion only (another === 0) and only when it fits.
  preferredTemplateId?: string;
};
// plan is null when nothing is safe for the group (blockedReason says why). Never throws: the screens call it during render.
export type StudioPlan = { plan: SessionPlan | null; gated: boolean; usable: boolean; blockedReason?: string; ideaError?: string };

export function studioPlan(input: StudioPlanInput): StudioPlan {
  const { pack, idea, ...rest } = input;
  const gated = isGated(pack, input);
  const ids = { ...(rest.batchId ? { batchId: rest.batchId } : {}), ...(rest.sessionId ? { sessionId: rest.sessionId } : {}) };
  const common = { pack, minutes: rest.minutes, level: rest.level, recentTemplateIds: rest.recentTemplateIds, roadmapWeek: rest.roadmapWeek, ageBand: rest.ageBand, ...ids };
  let plan: SessionPlan;
  try {
    const pref = !(Math.trunc(rest.another ?? 0)) && rest.preferredTemplateId && pack.sessionTemplates.some(t => t.id === rest.preferredTemplateId) ? rest.preferredTemplateId : undefined;
    if (!pack.physical) {
      const base = { ...common, another: rest.another, equipment: rest.equipment?.length ? rest.equipment : undefined };
      try { plan = buildPlan(pref ? { ...base, templateId: pref } : base); } catch { plan = buildPlan(base); }
    }
    else {
      // The engine applies the gate (hard filter, may be empty); the studio only picks among what it allows.
      const safe = chooseTemplates({ ...common, equipment: input.equipment });
      if (!safe.length) return { plan: null, gated, usable: false, blockedReason: superviseReason(pack, input), ...(idea ? { ideaError: IDEA_MISFIT } : {}) };
      const n = Math.trunc(rest.another ?? 0) || 0;
      plan = buildPlan({ ...common, equipment: input.equipment, templateId: (pref && safe.some(t => t.id === pref) ? pref : safe[((n % safe.length) + safe.length) % safe.length].id) });
      // "Have these ready" names only equipment the coach confirmed; other materials (paper, music) stay.
      const kit = packEquipment(pack), mine = input.equipment ?? [];
      plan = { ...plan, materials: plan.materials.filter(m => !kit.includes(m) || mine.includes(m)) };
    }
  } catch (e) {
    return { plan: null, gated, usable: false, blockedReason: reasonOf(e, pack, input), ...(idea ? { ideaError: IDEA_MISFIT } : {}) };
  }
  const usable = !gated;
  if (!idea) return { plan, gated, usable };
  if (!ideaFits(pack, input, idea)) return { plan, gated, usable, ideaError: pack.activities.some(a => a.id === idea.id) ? IDEA_MISFIT : 'This idea belongs to another pack.' };
  try { return { plan: addActivityToPlan(plan, idea, pack), gated, usable }; }
  catch (e) { return { plan, gated, usable, ideaError: e instanceof Error ? e.message : 'This idea could not be added.' }; }
}

// Try This on a physical pack: supervised ideas only, and only those the engine gate allows (same rule as plans).
export function tryThisPack(pack: ExpertisePack, s: Safety): ExpertisePack {
  if (!pack.physical) return pack;
  return { ...pack, activities: pack.activities.filter(a => ideaFits(pack, s, a)) };
}
export type StudioIdeaInput = Safety & { pack: ExpertisePack; coachId: string; date: string; history: IdeaHistory; maxMinutes?: 5 | 10 | 20 };
export function studioIdea(i: StudioIdeaInput): Activity | null {
  try { return pickTryThis({ pack: tryThisPack(i.pack, i), coachId: i.coachId, date: i.date, history: i.history, maxMinutes: i.maxMinutes, ageBand: i.ageBand, equipment: i.equipment }); }
  catch { return null; } // never throw during render; the screen shows its empty state
}

// VIS-06 (3.05): the Today "Try this" card opens ITS idea. The card's idea is shown when it is in this pack, passes the same
// gate as every other idea, fits the time chosen and was not dismissed this visit; otherwise the studio picks as usual.
export function cardIdea(pack: ExpertisePack, s: Safety, id: string | undefined, maxMinutes?: number, dismissed: string[] = []): Activity | null {
  if (!id || dismissed.includes(id)) return null;
  const a = pack.activities.find(x => x.id === id);
  return a && ideaFits(pack, s, a) && (!maxMinutes || a.minutes <= maxMinutes) ? a : null;
}

// VIS-07 (13.x, 5.x): a class on a holiday is skipped in the roadmap: the coach's own holidays (academy_holidays) first,
// then the fixed-date national holidays (src/classes/nationalHolidays). Nothing is cancelled; the row is only skipped.
export type HolidayDay = { on_date: string; name: string };
export const holidayName = (date: string, holidays: HolidayDay[] = []) => holidays.find(h => h.on_date === date)?.name ?? nationalHoliday(date);
export const withoutHolidays = (r: MonthRoadmap, holidays: HolidayDay[] = []): MonthRoadmap =>
  ({ ...r, weeks: r.weeks.map(w => ({ ...w, sessions: w.sessions.filter(x => !holidayName(x.date, holidays)) })) });

// 13.05: a roadmap row opens its plan. planForRoadmapSession throws when the row's template is no longer in the pack
// (a newer curriculum version removed it); the screen gets "removed" instead of a crash.
// A physical row whose plan does not fit the group's age and equipment is "unsafe" (QA-452): never opened from the roadmap.
export type RoadmapRowResult = { kind: 'plan'; plan: SessionPlan } | { kind: 'missing' } | { kind: 'removed'; templateId: string } | { kind: 'unsafe'; templateId: string; reason?: string };
export function roadmapRowPlan(roadmap: MonthRoadmap, sessionId: string, pack: ExpertisePack, safety: Safety = {}): RoadmapRowResult {
  const row = roadmap.weeks.flatMap(w => w.sessions).find(s => s.sessionId === sessionId);
  if (!row) return { kind: 'missing' };
  const t = pack.sessionTemplates.find(x => x.id === row.templateId);
  if (!t) return { kind: 'removed', templateId: row.templateId };
  if (!fits(pack, safety, t)) return { kind: 'unsafe', templateId: row.templateId, reason: superviseReason(pack, safety) };
  try {
    const plan = planForRoadmapSession(roadmap, sessionId, pack, { ageBand: safety.ageBand, equipment: safety.equipment });
    return plan ? { kind: 'plan', plan } : { kind: 'missing' };
  } catch (e) { return { kind: 'unsafe', templateId: row.templateId, reason: reasonOf(e, pack, safety) }; } // never throw during render
}
// "Reuse for my other batches": only batches teaching the same pack whose own age and equipment fit the plan.
export type ReuseTarget = Safety & { id: string; pack?: ExpertisePack };
export function reuseTargets(plan: SessionPlan, pack: ExpertisePack, targets: ReuseTarget[]): string[] {
  const t = pack.sessionTemplates.find(x => x.id === plan.templateId);
  if (!t) return [];
  return targets.filter(x => (x.pack ?? pack).code === plan.pack && fits(pack, x, t)).map(x => x.id);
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
