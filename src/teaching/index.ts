// Session Planning Engine: public interface (next class, planner, Try This, roadmap).
export { nextSession } from './nextSession';
export { addActivityToPlan, allocate, buildPlan, chooseTemplates, editStage, fitsGate, isGated, planHasIdea, reusePlan, SAFE_ALTERNATIVE, SAFE_PRE_KIT, safePlan, STAGE_ORDER, superviseNoAge, superviseNoFit, superviseReason, SUPERVISE_GATED, SUPERVISE_NEED_AGE, SUPERVISE_NEED_KIT } from './planner';
export type { GateItem, PlanInput, PlanStage, SafePlan, SafetyInput, SessionPlan } from './planner';
export { IDEA_STATES, markIdea, pickTryThis, safeTryThis, savedIdeas } from './tryThis';
export type { IdeaHistory, IdeaRecord, IdeaState, SafeIdea, TryThisInput } from './tryThis';
export { buildRoadmap, chooseVariant, editRoadmap, planForRoadmapSession } from './roadmap';
export type { MonthRoadmap, RoadmapEdit, RoadmapInput, RoadmapPlanWeek, RoadmapSession } from './roadmap';
// W2.6 (lane L3): saved ideas (12.06, 12.08) and session plans (11.10, 11.11) services.
export { loadIdeaHistory, loadSavedIdeas, SAVED_PAGE_SIZE, saveIdeaState } from './savedItemsService';
export { loadLastApprovedPlans, loadSessionPlan, reuseSavedPlan, savePlan, savePlanOver } from './sessionPlansService';
export type { PlanStatus, SavedPlan } from './sessionPlansService';
export { continueRoadmap, nextSuggestion } from './continuity';
export type { ContinuedRoadmap, ContinueRoadmapInput, NextSuggestion, NextSuggestionInput } from './continuity';
export { DISMISS_HIDE_DAYS, PREFERENCE_WEIGHTS, preferenceScore, rankByPreference } from './preferences';
