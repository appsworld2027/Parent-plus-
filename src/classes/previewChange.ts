// Requirement 4.10 (Scheduling, module 4; V4+ W4, lane L6): schedule scenario preview. Given a proposed change (move a
// batch's time or day, add a day, remove a day), shows weekly classes and hours and the overlaps before and after,
// without saving anything. Pure: works on copies of the upcoming sessions; `now` is passed in.
import { coachingGlance, type Glance, type ScheduleInput } from '../insights';
import { localParts, wallTime, type ClassSession } from './model';

export type ScheduleChange =
  | { kind: 'move_batch'; batchId: string; fromWeekday?: number; toWeekday?: number; toTime?: string }
  | { kind: 'add_day'; batchId: string; weekday: number; time?: string; minutes?: number }
  | { kind: 'remove_day'; batchId: string; weekday: number };
export type Load = { weeklySessions: number; weeklyHours: number };
export type ConflictPair = { batchIds: string[]; dates: string[] };
export type SchedulePreview =
  | { ok: true; before: Load; after: Load; days: { before: number[]; after: number[] }; conflictsBefore: ConflictPair[]; conflictsAfter: ConflictPair[];
      newConflicts: ConflictPair[]; saved: false; note: string }
  | { ok: false; error: string };

const DAY = 86_400_000, WINDOW_DAYS = 28, MIN_LEN = 10, MAX_LEN = 240; // class length limits as the planner and toBatchDraft
const NOTE = 'Preview only. Nothing changes until you save.';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const fail = (error: string): SchedulePreview => ({ ok: false, error });

// Overlaps grouped by batch pair (ids sorted), with the dates they clash on.
function conflicts(input: ScheduleInput & { holidays?: { on_date: string; name: string }[] }): ConflictPair[] {
  const pairs = new Map<string, ConflictPair>();
  const live = input.sessions.filter(s => s.status !== 'cancelled' && Date.parse(s.starts_at) > input.now.getTime())
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const active = new Set(input.batches.filter(b => !b.archived_at).map(b => b.id));
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    if (Date.parse(b.starts_at) >= Date.parse(a.ends_at)) break;
    if (a.batch_id === b.batch_id || !active.has(a.batch_id) || !active.has(b.batch_id)) continue;
    const ids = [a.batch_id, b.batch_id].sort(), key = ids.join('|'), date = localParts(a.starts_at, input.timezone).date;
    const p = pairs.get(key) ?? { batchIds: ids, dates: [] };
    if (!p.dates.includes(date)) p.dates.push(date);
    pairs.set(key, p);
  }
  return [...pairs.values()];
}
const load = (g: Glance): Load => ({ weeklySessions: g.weeklySessions, weeklyHours: g.weeklyHours });

export function previewChange(input: ScheduleInput & { holidays?: { on_date: string; name: string }[] }, change: ScheduleChange): SchedulePreview {
  const now = input.now.getTime();
  if (!['move_batch', 'add_day', 'remove_day'].includes((change as { kind?: string })?.kind ?? '')) return fail('That change cannot be previewed.');
  if (change.kind === 'move_batch' && change.toTime === undefined && change.toWeekday === undefined) return fail('Choose a new day or time to preview.');
  if (change.kind === 'add_day' && change.minutes !== undefined && !(Number.isInteger(change.minutes) && change.minutes >= MIN_LEN && change.minutes <= MAX_LEN))
    return fail(`Choose a class length between ${MIN_LEN} and ${MAX_LEN} minutes.`);
  const own = input.sessions.filter(s => s.batch_id === change.batchId && s.status !== 'cancelled' && Date.parse(s.starts_at) > now && Date.parse(s.starts_at) <= now + WINDOW_DAYS * DAY);
  if (!own.length) return fail('That batch has no upcoming classes to preview.');
  const days = [change.kind === 'move_batch' ? change.fromWeekday : change.weekday, change.kind === 'move_batch' ? change.toWeekday : undefined];
  if (days.some(d => d !== undefined && !(Number.isInteger(d) && d >= 0 && d <= 6))) return fail('Choose a day of the week.');
  const time = change.kind === 'remove_day' ? undefined : change.kind === 'move_batch' ? change.toTime : change.time;
  if (time !== undefined && !TIME.test(time)) return fail('Choose a time between 00:00 and 23:59.');

  const at = (date: string, t: string, minutes: number, from: ClassSession): ClassSession | null => {
    try { const s = wallTime(date, t, input.timezone); return { ...from, id: `${from.id}~preview-${date}`, starts_at: s, ends_at: new Date(Date.parse(s) + minutes * 60_000).toISOString() }; }
    catch { return null; }
  };
  if (change.kind === 'add_day' && own.some(s => weekdayOf(localParts(s.starts_at, input.timezone).date) === change.weekday))
    return fail('That batch already has classes on this day.'); // P147 LOW: nothing to add
  const ownIds = new Set(own.map(s => s.id));
  let changed: ClassSession[];
  if (change.kind === 'move_batch') {
    changed = own.map(s => {
      const { date, time: t } = localParts(s.starts_at, input.timezone), wd = weekdayOf(date);
      if (change.fromWeekday !== undefined && wd !== change.fromWeekday) return s;
      const shift = change.toWeekday === undefined ? 0 : (((change.toWeekday - wd) % 7) + 7) % 7;
      return at(addDays(date, shift), change.toTime ?? t, Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000), s) ?? s;
    });
  } else if (change.kind === 'remove_day') {
    changed = own.filter(s => weekdayOf(localParts(s.starts_at, input.timezone).date) !== change.weekday);
  } else {
    const ref = own[0], refLocal = localParts(ref.starts_at, input.timezone);
    const minutes = change.minutes ?? Math.round((Date.parse(ref.ends_at) - Date.parse(ref.starts_at)) / 60_000);
    const today = localParts(input.now.toISOString(), input.timezone).date;
    const added: ClassSession[] = [];
    for (let i = 0; i < WINDOW_DAYS; i++) {
      const d = addDays(today, i);
      if (weekdayOf(d) !== change.weekday) continue;
      const s = at(d, change.time ?? refLocal.time, minutes, ref);
      if (s && Date.parse(s.starts_at) > now) added.push(s);
    }
    changed = [...own, ...added];
  }
  const after = { ...input, sessions: [...input.sessions.filter(s => !ownIds.has(s.id)), ...changed] };
  const cb = conflicts(input), ca = conflicts(after);
  const had = new Set(cb.map(c => c.batchIds.join('|')));
  const gb = coachingGlance(input), ga = coachingGlance(after);
  return {
    ok: true, before: load(gb), after: load(ga), days: { before: gb.perDay, after: ga.perDay },
    conflictsBefore: cb, conflictsAfter: ca, newConflicts: ca.filter(c => !had.has(c.batchIds.join('|'))), saved: false, note: NOTE,
  };
}
