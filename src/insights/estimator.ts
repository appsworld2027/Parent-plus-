// Requirement 5.09: time-saving estimator from the coach's own inputs only, labelled "your estimate" and showing the
// inputs used. Never a measured or promised saving.
export const ESTIMATE_LABEL = 'your estimate';
export type TimeSavedEstimate = {
  label: typeof ESTIMATE_LABEL; minutesPerClass: number; weeklyClasses: number; weeklyHours: number; monthlyHours: number; text: string;
};
const clamp = (v: number, lo: number, hi: number) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
const one = (n: number) => Math.round(n * 10) / 10;

export function timeSavedEstimate(input: { minutesPerClass: number; weeklyClasses: number }): TimeSavedEstimate {
  const minutesPerClass = Math.round(clamp(input.minutesPerClass, 0, 30)), weeklyClasses = one(clamp(input.weeklyClasses, 0, 200));
  const weeklyHours = one((minutesPerClass * weeklyClasses) / 60), monthlyHours = one(weeklyHours * 52 / 12);
  const text = minutesPerClass === 0 ? 'Enter the minutes you save per class to see your estimate.'
    : `About ${weeklyHours} ${weeklyHours === 1 ? 'hour' : 'hours'} a week, by your estimate (${minutesPerClass} minutes × ${weeklyClasses} classes).`;
  return { label: ESTIMATE_LABEL, minutesPerClass, weeklyClasses, weeklyHours, monthlyHours, text };
}
