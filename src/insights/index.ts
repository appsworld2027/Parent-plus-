// Insights Engine: public interface (schedule observations and coaching at a glance).
export { coachingGlance } from './glance';
export type { BatchGlance, Glance } from './glance';
export { scheduleObservations } from './schedule';
export type { Observation, ObservationInput, ObservationKind } from './schedule';
export { upcoming, weeklySlots } from './pattern';
export type { ScheduleInput, Slot } from './pattern';
// W4 (lane L6): milestones (5.07, 15.09), progressive dashboard (5.08), time-saving estimator (5.09).
export { milestones } from './milestones';
export type { Milestone, MilestoneInput } from './milestones';
export { dataInsights } from './dataInsights';
export type { DataInsight, DataInsightInput, DataInsightKind, DataInsights } from './dataInsights';
export { ESTIMATE_LABEL, timeSavedEstimate } from './estimator';
export type { TimeSavedEstimate } from './estimator';
