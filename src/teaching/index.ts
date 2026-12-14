// Session Planning Engine: public interface (next class, planner, Try This, roadmap).
export { nextSession } from './nextSession';
export { addActivityToPlan, allocate, buildPlan, chooseTemplates, editStage, reusePlan } from './planner';
export type { PlanInput, PlanStage, SessionPlan } from './planner';
export { IDEA_STATES, markIdea, pickTryThis, savedIdeas } from './tryThis';
export type { IdeaHistory, IdeaRecord, IdeaState, TryThisInput } from './tryThis';
export { buildRoadmap, chooseVariant, editRoadmap, planForRoadmapSession } from './roadmap';
export type { MonthRoadmap, RoadmapEdit, RoadmapInput, RoadmapPlanWeek, RoadmapSession } from './roadmap';
export { continueRoadmap, nextSuggestion } from './continuity';
export type { ContinuedRoadmap, ContinueRoadmapInput, NextSuggestion, NextSuggestionInput } from './continuity';
