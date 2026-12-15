// Requirement 5.09: time-saving estimator from the coach's own inputs only, labelled "your estimate" and showing the
// inputs used. Never a measured or promised saving.
export const ESTIMATE_LABEL = 'your estimate';
export type TimeSavedEstimate = {
  label: typeof ESTIMATE_LABEL; minutesPerClass: number; weeklyClasses: number; weeklyHours: number; monthlyHours: number;
  adjusted: ('minutesPerClass' | 'weeklyClasses')[]; text: string;   // adjusted names any input clamped to 0–30 min or 0–200 classes
};
const clamp = (v: number, lo: number, hi: number) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
const one = (n: number) => Math.round(n * 10) / 10;

export function timeSavedEstimate(input: { minutesPerClass: number; weeklyClasses: number }): TimeSavedEstimate {
  const minutesPerClass = Math.round(clamp(input.minutesPerClass, 0, 30)), weeklyClasses = one(clamp(input.weeklyClasses, 0, 200));
  const adjusted: TimeSavedEstimate['adjusted'] = [];
  if (minutesPerClass !== input.minutesPerClass && Number.isFinite(input.minutesPerClass) && input.minutesPerClass > 30) adjusted.push('minutesPerClass');
  if (weeklyClasses !== input.weeklyClasses && Number.isFinite(input.weeklyClasses) && input.weeklyClasses > 200) adjusted.push('weeklyClasses');
  const weeklyHours = one((minutesPerClass * weeklyClasses) / 60), monthlyHours = one(weeklyHours * 52 / 12);
  const unit = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const inputs = `(${unit(minutesPerClass, 'minute', 'minutes')} × ${unit(weeklyClasses, 'class', 'classes')})`;
  const text = minutesPerClass === 0 ? 'Enter the minutes you save per class to see your estimate.'
    : weeklyClasses === 0 ? 'Add your classes to see your estimate.'
    : weeklyHours === 0 ? `Less than 0.1 hours a week, by your estimate ${inputs}.`
    : `About ${unit(weeklyHours, 'hour', 'hours')} a week, by your estimate ${inputs}.`;
  return { label: ESTIMATE_LABEL, minutesPerClass, weeklyClasses, weeklyHours, monthlyHours, adjusted, text };
}
