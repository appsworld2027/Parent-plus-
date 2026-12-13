// Module M5 "A little look at your coaching world" (requirements 5.01–5.04, 5.06 data). Scheduled time only.
import { batchWeeklyRate, mondayFirst, weeklySlots, WEEKDAYS, type ScheduleInput } from './pattern';

export type BatchGlance = { batchId: string; name: string; perWeek: number; minutes: number; days: string[]; time: string };
export type Glance = {
  batches: number; weeklySessions: number; weeklyHours: number; monthlyAverageSessions: number; annualHours: number;
  perDay: number[]; byBatch: BatchGlance[];
};

const oneDecimal = (n: number) => Math.round(n * 10) / 10;

export function coachingGlance(input: ScheduleInput): Glance {
  const slots = weeklySlots(input);
  const rate = batchWeeklyRate(input, slots);
  const perDay = [0, 0, 0, 0, 0, 0, 0];
  let minutes = 0, weekly = 0;
  // Each slot counts by how often it runs (D-V4P-15) and by its own length (a batch may run 60 min Monday, 90 min Thursday).
  for (const s of slots) { perDay[s.weekday] += s.perWeek; weekly += s.perWeek; minutes += s.perWeek * s.minutes; }
  weekly = Math.round(weekly * 100) / 100;
  for (let d = 0; d < 7; d++) perDay[d] = Math.round(perDay[d] * 100) / 100;
  const weeklyHours = oneDecimal(minutes / 60);
  const byBatch: BatchGlance[] = [];
  for (const b of input.batches.filter(x => !x.archived_at)) {
    const own = slots.filter(s => s.batchId === b.id);
    if (!own.length) continue;
    byBatch.push({ batchId: b.id, name: b.name, perWeek: Math.round((rate.get(b.id) ?? own.length) * 100) / 100, minutes: own[0].minutes,
      days: [...new Set(own.map(s => s.weekday))].sort(mondayFirst).map(d => WEEKDAYS[d]),
      time: own.map(s => s.time).sort()[0] });
  }
  return {
    batches: input.batches.filter(b => !b.archived_at).length,
    weeklySessions: weekly,
    weeklyHours,
    monthlyAverageSessions: Math.round((weekly * 52) / 12),
    annualHours: Math.round((minutes * 52) / 60),
    perDay, byBatch,
  };
}
