// Module M11 next-class plan (requirements 11.02–11.09, 11.11, 12.07). Pure: same input → same plan.
import { gateActivity, textGuardError, type Activity, type AgeBand, type ExpertisePack, type Level, type PackCode, type SessionTemplate, type StageKind } from '../curriculum';

export type PlanStage = { kind: StageKind; title: string; minutes: number; steps: string[] };
export type SessionPlan = {
  pack: PackCode; curriculumVersion: number; templateId: string; title: string; objective: string;
  minutes: number; stages: PlanStage[]; materials: string[]; observe: string[];
  batchId?: string; sessionId?: string;
};
export type PlanInput = {
  pack: ExpertisePack; minutes: number; ageBand?: AgeBand; level?: Level; groupSize?: number;
  equipment?: string[]; roadmapWeek?: number; recentTemplateIds?: string[]; another?: number; templateId?: string;
  batchId?: string; sessionId?: string;
};

const STAGE_ORDER: StageKind[] = ['warmup', 'main', 'explore', 'close'];
const MIN_MINUTES = 10, MAX_MINUTES = 240;

// Keep a filter only when it leaves something to choose from (a refinement never empties the list).
const NEEDS_GROUP = /\b(pairs?|partners?|teams?|each other|small groups?)\b/i;
const refine = <T>(list: T[], keep: (t: T) => boolean) => { const r = list.filter(keep); return r.length ? r : list; };

// G+1 safety gate (P12, D-V4P-06, 16.12; lane L4). On a physical pack, age band and equipment NEVER fall back: content the
// coach's age group or kit rules out is never offered. Before both are known (gated), only ground-level content made for
// every age band the pack serves, within the pre-gate kit. When nothing fits: no plan or idea, a safe alternative and a
// "Supervise" reason. Interim: L7's gateActivity / SAFE_PRE_EQUIPMENT / preGateTemplates (src/curriculum, PR pending) replace
// SAFE_PRE_KIT and the per-item check when they merge.
export const SAFE_PRE_KIT: readonly string[] = Object.freeze(['open floor space', 'mats']);
export const SAFE_ALTERNATIVE = 'Warm-up and observation only';
export const SUPERVISE_GATED = 'Supervise closely: choose the age group and the equipment you have to see every exercise.';
export const SUPERVISE_NEED_AGE = 'Supervise closely: choose the age group to see every exercise.';
export const SUPERVISE_NEED_KIT = 'Supervise closely: choose the equipment you have to see every exercise.';
export const superviseNoFit = (ageBand: AgeBand, equipment: string[]) =>
  `Supervise closely: nothing here fits ages ${ageBand} with ${equipment.length ? equipment.join(', ') : 'no equipment'}. Add the equipment you have or choose another age group.`;
export const superviseNoAge = (ageBand: string) => `Supervise closely: nothing here is made for ages ${ageBand}. Choose another age group.`;
export type SafetyInput = { ageBand?: AgeBand; equipment?: string[] };
export type GateItem = { ageBands: AgeBand[]; equipment: string[] };
const AGE_BANDS: readonly string[] = ['3-5', '6-8', '9-12', '13+'];
const norm = (e: string) => e.trim().toLowerCase();
const hasKit = (s: SafetyInput) => !!(s.equipment && s.equipment.length);
const hasAge = (s: SafetyInput) => s.ageBand !== undefined;
export const isGated = (pack: ExpertisePack, s: SafetyInput) => pack.physical && !(hasAge(s) && hasKit(s));
const packBands = (pack: ExpertisePack) => [...new Set([...pack.sessionTemplates, ...pack.activities].flatMap(x => x.ageBands))];
// Strictest wins (QA #457). Kit: while gated, only the ground-level kit AND only what the coach stated (intersection); once
// both are known, the stated kit. Age: a stated band is always honoured (an invalid band or one the pack does not serve gives
// nothing); unknown age = content made for every band the pack serves.
// Until age AND kit are known, a skill with a safety rule (a roll, a kick, a breakfall) waits, although its lesson asks for no more than floor and mats:
// nobody has said yet that there are mats (24 Dec 2026).
const SHOWN = ['title', 'objective', 'stages', 'preparation', 'steps', 'easier', 'harder'];
const namesSkill = (pack: ExpertisePack, item: GateItem) => !gateActivity(pack.code, Object.entries(item).filter(([k]) => SHOWN.includes(k)).map(([, v]) => JSON.stringify(v)).join(' \n '), { specialisation: 'all' }).allowed;
export function fitsGate(pack: ExpertisePack, s: SafetyInput, item: GateItem): boolean {
  if (!pack.physical) return true;
  const stated = hasKit(s) ? new Set(s.equipment!.map(norm)) : null;
  const pre = new Set(SAFE_PRE_KIT.map(norm));
  const kit = isGated(pack, s) ? (stated ? new Set([...pre].filter(e => stated.has(e))) : pre) : stated!;
  const age = hasAge(s) ? AGE_BANDS.includes(s.ageBand as string) && item.ageBands.includes(s.ageBand!) : packBands(pack).every(b => item.ageBands.includes(b));
  return age && item.equipment.every(e => kit.has(norm(e))) && !(isGated(pack, s) && namesSkill(pack, item));
}
// The reason names what is missing; an age the pack does not serve is said plainly (not "add equipment").
function gateReason(pack: ExpertisePack, s: SafetyInput): string {
  if (hasAge(s) && !(AGE_BANDS.includes(s.ageBand as string) && packBands(pack).includes(s.ageBand!))) return superviseNoAge(String(s.ageBand));
  if (!isGated(pack, s)) return superviseNoFit(s.ageBand!, s.equipment!);
  return !hasAge(s) && !hasKit(s) ? SUPERVISE_GATED : !hasAge(s) ? SUPERVISE_NEED_AGE : SUPERVISE_NEED_KIT;
}
export { gateReason as superviseReason };

export function chooseTemplates(input: Omit<PlanInput, 'minutes'>): SessionTemplate[] {
  const { pack } = input;
  if (!pack.sessionTemplates.length) throw new Error(`The ${pack.label} pack has no session templates.`);
  // Physical packs: the gate is a hard filter (may return []); other packs keep the never-empty refinements.
  let list = pack.physical ? pack.sessionTemplates.filter(t => fitsGate(pack, input, t)) : pack.sessionTemplates;
  if (!list.length) return [];
  if (input.ageBand && !pack.physical) list = refine(list, t => t.ageBands.includes(input.ageBand!));
  if (input.level) list = refine(list, t => t.levels.includes(input.level!));
  // 11.08: one-to-one (group size 1) skips templates that need a partner, a team or a group.
  if (input.groupSize === 1) list = refine(list, t => !NEEDS_GROUP.test(t.stages.flatMap(s => [s.title, ...s.steps]).join(' ')));
  if (input.equipment && !pack.physical) { const have = new Set(input.equipment); list = refine(list, t => t.equipment.every(e => have.has(e))); }
  if (input.roadmapWeek) {
    const week = pack.roadmaps[0]?.weeks[input.roadmapWeek - 1];
    if (week) { const order = week.templateIds; const inWeek = list.filter(t => order.includes(t.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); if (inWeek.length) list = [...inWeek, ...list.filter(t => !order.includes(t.id))]; }
  }
  if (input.recentTemplateIds?.length) { const recent = new Set(input.recentTemplateIds.slice(-3)); list = refine(list, t => !recent.has(t.id)); }
  return list;
}

// Largest-remainder rounding so stage minutes always add up to the class length; ties go to the later stage.
export function allocate(weights: number[], minutes: number): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map(w => (w / total) * minutes);
  const out = raw.map(Math.floor);
  let left = minutes - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, rem: r - Math.floor(r) })).sort((a, b) => b.rem - a.rem || b.i - a.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k].i]++;
  // Every stage gets at least a minute: borrow from the largest.
  for (let i = 0; i < out.length; i++) if (out[i] < 1) { const big = out.indexOf(Math.max(...out)); out[big]--; out[i]++; }
  return out;
}

export function buildPlan(input: PlanInput): SessionPlan {
  if (!Number.isInteger(input.minutes) || input.minutes < MIN_MINUTES || input.minutes > MAX_MINUTES) throw new Error(`A class duration must be between ${MIN_MINUTES} and ${MAX_MINUTES} minutes.`);
  const { pack } = input;
  const forced = input.templateId ? pack.sessionTemplates.find(t => t.id === input.templateId) : undefined;
  if (input.templateId && !forced) throw new Error(`The ${pack.label} pack has no template "${input.templateId}".`);
  if (forced && !fitsGate(pack, input, forced)) throw new Error(gateReason(pack, input));
  const list = forced ? [forced] : chooseTemplates(input);
  if (!list.length) throw new Error(gateReason(pack, input));
  const n = Math.trunc(input.another ?? 0) || 0;
  const t = list[((n % list.length) + list.length) % list.length];
  const stages = [...t.stages].sort((a, b) => STAGE_ORDER.indexOf(a.kind) - STAGE_ORDER.indexOf(b.kind));
  const mins = allocate(stages.map(s => s.weight), input.minutes);
  const observe = [...t.observe];
  for (const d of pack.observationDimensions) if (observe.length < 2 && !observe.includes(d)) observe.push(d);
  return {
    pack: pack.code, curriculumVersion: pack.version, templateId: t.id, title: t.title, objective: t.objective,
    minutes: input.minutes, stages: stages.map((s, i) => ({ kind: s.kind, title: s.title, minutes: mins[i], steps: [...s.steps] })),
    materials: [...t.materials], observe: observe.slice(0, 3),
    ...(input.batchId ? { batchId: input.batchId } : {}), ...(input.sessionId ? { sessionId: input.sessionId } : {}),
  };
}

// The gate made visible: { plan: null, alternative, reason } instead of an unsafe fallback. gated = age or equipment unknown.
export type SafePlan = { plan: SessionPlan | null; gated: boolean; alternative?: string; reason?: string };
export function safePlan(input: PlanInput): SafePlan {
  const gated = isGated(input.pack, input);
  const reason = input.pack.physical && gated ? { reason: gateReason(input.pack, input) } : {};
  if (input.pack.physical && !chooseTemplates(input).length) return { plan: null, gated, alternative: SAFE_ALTERNATIVE, reason: gateReason(input.pack, input) };
  return { plan: buildPlan(input), gated, ...reason };
}

const total = (stages: PlanStage[]) => stages.reduce((n, s) => n + s.minutes, 0);

export function editStage(plan: SessionPlan, index: number, patch: Partial<Pick<PlanStage, 'title' | 'steps' | 'minutes'>>): SessionPlan {
  if (!Number.isInteger(index) || index < 0 || index >= plan.stages.length) throw new Error('That stage does not exist in this plan.');
  if (patch.title !== undefined && !patch.title.trim()) throw new Error('A stage title cannot be empty.');
  if (patch.minutes !== undefined && (!Number.isInteger(patch.minutes) || patch.minutes < 1)) throw new Error('Stage minutes must be a whole number of at least 1.');
  for (const text of [patch.title ?? '', ...(patch.steps ?? [])]) { const e = textGuardError(text); if (e) throw new Error(`This text ${e}.`); }
  const stages = plan.stages.map((s, i) => i !== index ? { ...s, steps: [...s.steps] } : {
    ...s, title: patch.title?.trim() ?? s.title, steps: patch.steps ? patch.steps.map(x => x.trim()).filter(Boolean) : [...s.steps], minutes: patch.minutes ?? s.minutes,
  });
  if (total(stages) > MAX_MINUTES) throw new Error(`A plan cannot be longer than ${MAX_MINUTES} minutes.`);
  return { ...plan, stages, minutes: total(stages) };
}

// 11.11: an approved plan can be applied to another batch that teaches the same subject.
export function reusePlan(plan: SessionPlan, targetPack: PackCode, batchId: string): SessionPlan | null {
  if (targetPack !== plan.pack) return null;
  const { sessionId: _s, ...rest } = plan;
  return { ...rest, batchId, stages: plan.stages.map(s => ({ ...s, steps: [...s.steps] })), materials: [...plan.materials], observe: [...plan.observe] };
}

const ideaLine = (idea: Activity) => `Try this: ${idea.title} (`;
// True when this idea is already one of the plan's steps, so adding it twice never repeats it.
export const planHasIdea = (plan: SessionPlan, idea: Activity): boolean => plan.stages.some(s => s.steps.some(x => x.startsWith(ideaLine(idea))));

// 12.07: put a Try This idea into the explore stage, borrowing minutes from the main stage (kept at 5+) so the total holds.
export function addActivityToPlan(plan: SessionPlan, idea: Activity, pack: ExpertisePack): SessionPlan {
  if (pack.code !== plan.pack || !pack.activities.some(a => a.id === idea.id)) throw new Error('This idea belongs to another pack.');
  if (pack.physical && !idea.supervised) throw new Error('Only supervised activities can join a movement class.');
  const stages = plan.stages.map(s => ({ ...s, steps: [...s.steps] }));
  const explore = stages.find(s => s.kind === 'explore') ?? stages[stages.length - 1];
  const main = stages.find(s => s.kind === 'main');
  const need = idea.minutes - explore.minutes;
  if (need > 0 && main && main !== explore) { const take = Math.min(need, Math.max(0, main.minutes - 5)); main.minutes -= take; explore.minutes += take; }
  explore.steps = [`${ideaLine(idea)}${Math.min(idea.minutes, explore.minutes)} min)`, ...idea.steps, ...explore.steps];
  return { ...plan, stages };
}
