// Learning module: public UI entry (React cards for the Feedback studio, W4 lane L11), registered in UI_ENTRIES of
// tests/v4plus/module-boundaries.test.ts so V4 screens may import it. index.ts stays React-free; the pure view-model is
// familyView.ts (re-exported here for screens and tests).
export { WeeklyPlanCard } from './WeeklyPlanCard';
export { HomePracticeCard } from './HomePracticeCard';
export { ParentPreviewCard } from './ParentPreviewCard';
export { GROUP_HELD, MOVEMENT_REASON, groupTextError, homePracticeView, safeParentPreview, weeklyPlanView } from './familyView';
export type { FamilyStudent, WeeklyPlanView } from './familyView';
