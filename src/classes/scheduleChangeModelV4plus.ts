// V4+ W4 lane L12: view model for "Need a different time?" (requirements 4.07 replacement suggestions, 4.10 scenario
// preview). Pure: composes replacementSlots and previewChange (lane L6) and formats their output; nothing is created or
// saved here. Every figure is an engine result from the coach's own schedule. `now` is passed in.
import { localParts, type ClassSession } from './model';
import { previewChange } from './previewChange';
import { replacementSlots, type ReplacementSlot } from './replacementSlots';
import type { Batch } from '../roster/model';

export type ScheduleChangeInput = {
  now: Date; timezone: string; batches: Batch[]; sessions: ClassSession[]; holidays: { on_date: string; name: string }[]; sessionId: string;
};
// 'move' (default): the changed class's weekday moves to another day/time; 'add': the batch gains one more weekday (4.10).
export type PreviewChoice = { mode?: 'move' | 'add'; toWeekday: number; toTime?: string };
export type PreviewView = { ok: true; lines: string[]; clashes: string[]; noClash: string | null } | { ok: false; error: string };
export type ScheduleChangeModel = {
  title: string; missing: string | null; classLine: string | null; weekday: number | null; time: string | null;
  slotsTitle: string; slots: ReplacementSlot[]; slotsEmpty: string | null; slotsNote: string;
  previewTitle: string; previewPrompt: string; previewNote: string; preview: PreviewView | null;
};

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayMonth = (date: string) => { const [, m, d] = date.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export function scheduleChangeModel(input: ScheduleChangeInput, choice: PreviewChoice | null): ScheduleChangeModel {
  const s = input.sessions.find(x => x.id === input.sessionId);
  const names = new Map(input.batches.map(b => [b.id, b.name]));
  const common = {
    title: 'Need a different time?', slotsTitle: 'Suggested for your approval', slotsNote: 'Nothing is created until you choose and save.',
    previewTitle: 'Preview a change', previewPrompt: 'Pick a day to preview moving this batch.', previewNote: 'Preview only. Nothing changes until you save.',
  };
  const empty = (missing: string) => ({ ...common, missing, classLine: null, weekday: null, time: null, slots: [], slotsEmpty: null, preview: null });
  if (!s) return empty('This class is no longer on your schedule.');
  // A batch missing from the list or archived has no weekly load to preview (it would read 0 → 0); say so instead.
  if (!input.batches.some(b => b.id === s.batch_id && !b.archived_at)) return empty('This batch is no longer active.');
  const { date, time } = localParts(s.starts_at, input.timezone);
  const weekday = weekdayOf(date);
  const slots = replacementSlots(input, s.id);
  let preview: PreviewView | null = null;
  if (choice) {
    const p = choice.mode === 'add'
      ? previewChange(input, { kind: 'add_day', batchId: s.batch_id, weekday: choice.toWeekday, time: choice.toTime ?? time })
      : previewChange(input, { kind: 'move_batch', batchId: s.batch_id, fromWeekday: weekday, toWeekday: choice.toWeekday, toTime: choice.toTime ?? time });
    if (!p.ok) preview = { ok: false, error: p.error };
    else {
      const clashes = p.newConflicts.map(c => {
        const others = c.batchIds.filter(id => id !== s.batch_id).map(id => names.get(id) ?? 'another batch');
        return `Clashes with ${(others.length ? others : ['another batch']).join(' and ')} on ${c.dates.map(dayMonth).join(', ')}`;
      });
      preview = {
        ok: true, lines: [`Classes a week: ${p.before.weeklySessions} → ${p.after.weeklySessions}`, `Hours a week: ${p.before.weeklyHours} → ${p.after.weeklyHours}`],
        clashes, noClash: clashes.length ? null : 'No new clashes.',
      };
    }
  }
  return {
    ...common, missing: null, weekday, time,
    classLine: `${names.get(s.batch_id) ?? 'Class'} · ${WEEKDAYS[weekday]}, ${dayMonth(date)} · ${time}`,
    slots, slotsEmpty: slots.length ? null : 'No free slot at this time this week. Try a change below.', preview,
  };
}

// Class-form prefill for a chosen suggestion (4.07): the slot's own local date and times. A class that ends after midnight
// ends on the next day. Nothing is saved; the coach reviews and saves in the existing class form.
export function slotToDraftTimes(slot: ReplacementSlot): { startDate: string; startTime: string; endDate: string; endTime: string } {
  const endDate = slot.to < slot.from ? new Date(Date.parse(`${slot.date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10) : slot.date;
  return { startDate: slot.date, startTime: slot.from, endDate, endTime: slot.to };
}
