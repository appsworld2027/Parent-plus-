// Space module: public interface (flag, studio rules, page draft prefill). React-free; the screens are in ui.ts.
export { personalisedSpaceEnabled, spaceEnv } from './flag';
export type { SpaceFlagInput } from './flag';
export {
  AGE_BANDS, ageLabel, baseEquipment, batchComparison, isGated, packEquipment, PLAN_LENGTHS, roadmapRowPlan, roadmapSessionCount,
  studioIdea, studioPlan, tryThisPack, weekdayBars,
} from './studio';
export type { BatchRow, DayBar, RoadmapRowResult, Safety, StudioIdeaInput, StudioPlan, StudioPlanInput } from './studio';
export { draftFromPersona } from './pageDraft';
export type { PageDraft, PageDraftOptions, PageDraftValues } from './pageDraft';
