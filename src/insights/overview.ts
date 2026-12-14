// V4+ W4 lane L12: view model for "Your coaching at a glance" (requirements 5.07, 15.09 milestones; 5.08 progressive
// dashboard; 5.09 time-saving estimator). Pure: composes the Insights engines and formats their output; it adds no
// number of its own (every figure is an engine result or the coach's own input) and no completion score. `now` is passed in.
import type { ClassSession } from '../classes/model';
import type { Batch } from '../roster/model';
import { dataInsights, type DataInsight, type DataInsightInput } from './dataInsights';
import { timeSavedEstimate, ESTIMATE_LABEL, type TimeSavedEstimate } from './estimator';
import { coachingGlance } from './glance';
import { milestones, type Milestone } from './milestones';

export type OverviewInput = Omit<DataInsightInput, 'now'> & {
  now: Date; timezone: string; batches: Batch[]; sessions: ClassSession[];
  parentConnections: { connected_at: string }[]; minutesPerClass?: number;
};
export type OverviewModel = {
  title: string;
  milestonesTitle: string; milestones: (Milestone & { line: string })[]; milestonesEmpty: string | null;
  dashboardTitle: string; insights: DataInsight[]; waiting: string[];
  estimateTitle: string; estimate: TimeSavedEstimate; inputs: string[];
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (date: string) => { const [y, m, d] = date.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
export const MIN_SAVED = 0, MAX_SAVED = 30;

export function overviewModel(input: OverviewInput): OverviewModel {
  const found = milestones({ sessions: input.sessions, parentConnections: input.parentConnections, now: input.now, timezone: input.timezone });
  const data = dataInsights({ now: input.now, attendance: input.attendance, enrolments: input.enrolments, fees: input.fees });
  const glance = coachingGlance({ batches: input.batches, sessions: input.sessions, now: input.now, timezone: input.timezone });
  const estimate = timeSavedEstimate({ minutesPerClass: input.minutesPerClass ?? MIN_SAVED, weeklyClasses: glance.weeklySessions });
  return {
    title: 'Your coaching at a glance',
    milestonesTitle: 'Milestones',
    milestones: found.map(m => ({ ...m, line: `${m.title} · ${day(m.reachedOn)}` })),
    milestonesEmpty: found.length ? null : 'Milestones appear from real events, never projections.',
    dashboardTitle: 'Your classes in numbers',
    insights: data.insights,
    waiting: data.waiting.map(w => w.note),
    estimateTitle: `Your time, ${ESTIMATE_LABEL}`,
    estimate,
    inputs: [`Minutes you save per class (you set this): ${estimate.minutesPerClass}`, `Classes a week (from your schedule): ${estimate.weeklyClasses}`],
  };
}
