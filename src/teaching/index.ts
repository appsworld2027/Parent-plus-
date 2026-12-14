// Session Planning Engine: public interface (next class, planner, Try This, roadmap).
export { nextSession } from './nextSession';
export { addActivityToPlan, allocate, buildPlan, chooseTemplates, editStage, reusePlan } from './planner';
export type { PlanInput, PlanStage, SessionPlan } from './planner';
export { IDEA_STATES, markIdea, pickTryThis, savedIdeas } from './tryThis';
export type { IdeaHistory, IdeaRecord, IdeaState, TryThisInput } from './tryThis';
export { buildRoadmap, chooseVariant, editRoadmap, planForRoadmapSession } from './roadmap';
export type { MonthRoadmap, RoadmapEdit, RoadmapInput, RoadmapPlanWeek, RoadmapSession } from './roadmap';
// W2.6 (lane L3): saved ideas (12.06, 12.08) and session plans (11.10, 11.11) services.
export { loadIdeaHistory, loadSavedIdeas, SAVED_PAGE_SIZE, saveIdeaState } from './savedItemsService';
export { loadSessionPlan, reuseSavedPlan, savePlan } from './sessionPlansService';
export type { PlanStatus, SavedPlan } from './sessionPlansService';
export { continueRoadmap, nextSuggestion } from './continuity';
export type { ContinuedRoadmap, ContinueRoadmapInput, NextSuggestion, NextSuggestionInput } from './continuity';
