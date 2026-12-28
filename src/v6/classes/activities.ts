// The activities of one class (V6.6-CHG-43, V6-GAP-23): the stages of its lesson, in the order they are taught. Pure.
// A stage of the library has no id of its own, so its key is course, lesson and place; one the coach named goes by its name. No skill belongs to a stage: "Builds" is what the whole lesson looks for.
import { CLASS_REVIEW_LIMITS, libraryActivityKey, ownActivityKey } from '../../contracts/classReview';
import type { ExpertisePack, StageKind } from '../../curriculum/lessons';
import { STAGE_ORDER, type SessionPlan } from '../../teaching';

export type ClassActivity = { key: string; name: string; /** Which part of the lesson it is. */ kind: StageKind; minutes: number };
type Lesson = Pick<SessionPlan, 'pack' | 'templateId' | 'stages' | 'curriculumVersion'>;
/** `pack`: the course of the plan. Not there: every stage goes by its name. A plan without stages, only the coach's own words, has no activities. */
export function activitiesOf(plan: Lesson | null | undefined, pack: Pick<ExpertisePack, 'code' | 'version' | 'sessionTemplates'> | null | undefined): ClassActivity[] {
  const lesson = pack && plan && pack.code === plan.pack ? pack.sessionTemplates.find(t => t.id === plan.templateId) : undefined, seen = new Set<string>();
  const taught = [...(lesson?.stages ?? [])].sort((a, b) => STAGE_ORDER.indexOf(a.kind) - STAGE_ORDER.indexOf(b.kind)); // as the planner puts them
  return (plan?.stages ?? []).flatMap((s, i) => {
    // In a plan from another edition of the course the title may have been corrected since: place and part tell it.
    const own = taught[i], key = own && (own.title === s.title || (plan!.curriculumVersion !== pack!.version && own.kind === s.kind)) ? libraryActivityKey(plan!.pack, plan!.templateId, i) : ownActivityKey(s.title); if (!key || seen.has(key)) return [];
    seen.add(key); return [{ key, name: s.title.slice(0, CLASS_REVIEW_LIMITS.activityName), kind: s.kind, minutes: s.minutes }];
  });
}
/** What the lesson looks for, in the course's own words, at most three. */
export const buildsOf = (plan: Pick<SessionPlan, 'observe'> | null | undefined): string[] => (plan?.observe ?? []).slice(0, 3).map(s => s.charAt(0).toUpperCase() + s.slice(1));
