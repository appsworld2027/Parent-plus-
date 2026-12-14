// Space module: public interface (flag, studio rules, page draft prefill). React-free; the screens are in ui.ts.
export { personalisedSpaceEnabled, spaceEnv } from './flag';
export type { SpaceFlagInput } from './flag';
export {
  AGE_BANDS, ageLabel, baseEquipment, GROUND_LEVEL, batchComparison, IDEA_MISFIT, ideaFits, isGated, NO_SAFE_PLAN, packEquipment, PLAN_LENGTHS, reuseTargets, roadmapRowPlan, roadmapSessionCount,
  studioIdea, studioPlan, tryThisPack, weekdayBars,
} from './studio';
export type { BatchRow, DayBar, ReuseTarget, RoadmapRowResult, Safety, StudioIdeaInput, StudioPlan, StudioPlanInput } from './studio';
export { draftFromPersona } from './pageDraft';
export type { PageDraft, PageDraftOptions, PageDraftValues } from './pageDraft';
