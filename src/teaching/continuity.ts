// Requirements 11.12 and 13.09: teaching continuity. The next plan follows the roadmap week and the last approved plan;
// the next roadmap continues from the sessions actually taught. Pure: no clock (now is passed in), no storage.
// Versioning rule (MODULE-CONTRACTS module 10): an approved roadmap keeps its curriculum version.
import type { AgeBand, ExpertisePack, Level, RoadmapWeek } from '../curriculum';
import type { ClassSession } from '../classes/model';
import { buildPlan, fitsGate, type SessionPlan } from './planner';
import { buildRoadmap, type MonthRoadmap, type RoadmapPlanWeek } from './roadmap';

export type NextSuggestionInput = {
  pack: ExpertisePack; minutes: number; roadmap?: MonthRoadmap | null; sessionId?: string; lastApproved?: SessionPlan | null;
  ageBand?: AgeBand; level?: Level; equipment?: string[]; batchId?: string;
};
export type NextSuggestion = { plan: SessionPlan; follows: { roadmapWeek: number | null; after: string | null } };

// Next template after `after` inside week `w` (0-based) of `weeks`; past the week's end, the next week's first; after the
// last week, week 1 again (a new month continues through continueRoadmap).
function stepAfter(weeks: RoadmapWeek[], w: number, after: string): { week: number; templateId: string } {
  const ids = weeks[w].templateIds, i = ids.indexOf(after);
  if (i >= 0 && i + 1 < ids.length) return { week: w, templateId: ids[i + 1] };
  const nw = (w + 1) % weeks.length;
  return { week: nw, templateId: weeks[nw].templateIds[0] };
}

export function nextSuggestion(input: NextSuggestionInput): NextSuggestion {
  const { pack, roadmap } = input;
  const last = input.lastApproved && input.lastApproved.pack === pack.code ? input.lastApproved : null;
  const variant = pack.roadmaps.find(r => r.id === roadmap?.variantId) ?? pack.roadmaps[0];
  let week: number | null = null, templateId: string | undefined;
  const w = roadmap && input.sessionId ? roadmap.weeks.findIndex(x => x.sessions.some(s => s.sessionId === input.sessionId)) : -1;
  if (roadmap && w >= 0) {
    week = w;
    templateId = roadmap.weeks[w].sessions.find(s => s.sessionId === input.sessionId)!.templateId;
    if (last && templateId === last.templateId) {
      const ids = roadmap.weeks[w].templateIds, i = ids.indexOf(templateId);
      if (ids.length > 1) templateId = ids[(i + 1) % ids.length];
    }
  } else if (variant?.weeks.length) {
    const lw = last ? variant.weeks.findIndex(x => x.templateIds.includes(last.templateId)) : -1;
    const step = lw >= 0 ? stepAfter(variant.weeks, lw, last!.templateId) : { week: 0, templateId: variant.weeks[0].templateIds[0] };
    week = step.week; templateId = step.templateId;
  }
  if (templateId && !pack.sessionTemplates.some(t => t.id === templateId)) templateId = undefined;
  // G+1 safety gate (lane L4): a roadmap step the coach's age group or kit rules out is never forced; the planner picks a safe one.
  const step = templateId ? pack.sessionTemplates.find(t => t.id === templateId) : undefined;
  if (step && !fitsGate(pack, input, step)) templateId = undefined;
  const plan = buildPlan({
    pack, minutes: input.minutes, templateId, ageBand: input.ageBand, level: input.level, equipment: input.equipment,
    batchId: input.batchId ?? roadmap?.batchId, sessionId: input.sessionId,
  });
  return {
    plan: { ...plan, curriculumVersion: roadmap?.curriculumVersion ?? plan.curriculumVersion },
    follows: { roadmapWeek: week === null ? null : week + 1, after: last ? last.templateId : null },
  };
}

export type ContinueRoadmapInput = {
  previous: MonthRoadmap; taughtSessionIds: string[]; pack: ExpertisePack;
  sessions: ClassSession[]; now: Date; timezone: string; ageBand?: AgeBand; level?: Level;
};
export type ContinuedRoadmap = MonthRoadmap & { continuedFrom: { variantId: string; completedWeeks: number } };

// A week is done when it had sessions and every one of them was taught. Unfinished weeks carry over first (with the
// coach's own theme edits), then the pack roadmap continues from week 1.
export function continueRoadmap(input: ContinueRoadmapInput): ContinuedRoadmap {
  const { previous, pack } = input;
  const taught = new Set(input.taughtSessionIds);
  const done = (w: RoadmapPlanWeek) => w.sessions.length > 0 && w.sessions.every(s => taught.has(s.sessionId));
  const carried = previous.weeks.filter(w => !done(w)).map(w => ({ theme: w.theme, templateIds: [...w.templateIds] }));
  const variant = pack.roadmaps.find(r => r.id === previous.variantId) ?? pack.roadmaps[0];
  const queue = [...carried];
  for (let k = 0; queue.length < previous.weeks.length && variant?.weeks.length; k++) {
    const w = variant.weeks[k % variant.weeks.length];
    queue.push({ theme: w.theme, templateIds: [...w.templateIds] });
  }
  const fresh = buildRoadmap({ pack, batchId: previous.batchId, sessions: input.sessions, now: input.now, timezone: input.timezone, ageBand: input.ageBand, level: input.level });
  const weeks = fresh.weeks.map((w, i) => {
    const q = queue[i] ?? w;
    return { theme: q.theme, templateIds: q.templateIds, sessions: w.sessions.map((s, j) => ({ ...s, templateId: q.templateIds[j % q.templateIds.length] })) };
  });
  return {
    ...fresh, variantId: previous.variantId, curriculumVersion: previous.curriculumVersion, title: previous.title, weeks,
    continuedFrom: { variantId: previous.variantId, completedWeeks: previous.weeks.length - carried.length },
  };
}
