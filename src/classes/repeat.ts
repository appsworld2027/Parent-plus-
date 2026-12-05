// G2 repeating classes: a weekly pattern is planned and previewed first; nothing is created by planning.
import { wallTime, type ClassDraft } from './model';
import { nationalHoliday } from './nationalHolidays';

export const MAX_WEEKS = 12, DEFAULT_WEEKS = 8;
export type RepeatInput = { batch: string; startDate: string; startTime: string; endTime: string; room: string; weeks: number };
export type RepeatItem = { date: string; startTime: string; endTime: string; draft: ClassDraft };
export type RepeatSkip = { date: string; reason: 'holiday' | 'already scheduled' | 'clock change'; detail: string };
export type RepeatPlan = { ok: true; items: RepeatItem[]; skipped: RepeatSkip[] } | { ok: false; reason: string };
export type RepeatContext = { timezone: string; existing: { batch_id: string; starts_at: string }[]; holidayDates?: string[]; newId: () => string };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const validDate = (d: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const t = Date.parse(`${d}T12:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d && Number(d.slice(0, 4)) >= 2000 && Number(d.slice(0, 4)) <= 2100; };
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export function planRepeats(i: RepeatInput, ctx: RepeatContext): RepeatPlan {
  const no = (reason: string) => ({ ok: false as const, reason });
  if (!i.batch) return no('Choose a batch.');
  if (!validDate(i.startDate)) return no('Enter the first class date as YYYY-MM-DD.');
  if (!TIME.test(i.startTime) || !TIME.test(i.endTime)) return no('Enter times as HH:MM, for example 16:00.');
  if (i.endTime <= i.startTime) return no('Class end must be after its start.');
  if (!Number.isInteger(i.weeks) || i.weeks < 1 || i.weeks > MAX_WEEKS) return no(`Choose between 1 and ${MAX_WEEKS} weeks.`);
  if (i.room.trim().length > 100) return no('Use up to 100 characters for the location.');
  const taken = new Set(ctx.existing.filter(e => e.batch_id === i.batch).map(e => new Date(e.starts_at).toISOString()));
  const off = new Set(ctx.holidayDates ?? []);
  const items: RepeatItem[] = [], skipped: RepeatSkip[] = [];
  for (let w = 0; w < i.weeks; w++) {
    const date = addDays(i.startDate, w * 7);
    const name = nationalHoliday(date); if (name || off.has(date)) { skipped.push({ date, reason: 'holiday', detail: name ?? 'Marked as a holiday.' }); continue; }
    let starts: string;
    try { starts = wallTime(date, i.startTime, ctx.timezone); wallTime(date, i.endTime, ctx.timezone); } catch (e) { skipped.push({ date, reason: 'clock change', detail: e instanceof Error ? e.message : 'The time changes with the clock.' }); continue; }
    if (taken.has(starts)) { skipped.push({ date, reason: 'already scheduled', detail: 'A class is already scheduled then.' }); continue; }
    items.push({ date, startTime: i.startTime, endTime: i.endTime, draft: { id: ctx.newId(), batch: i.batch, startDate: date, startTime: i.startTime, endDate: date, endTime: i.endTime, room: i.room.trim(), status: 'scheduled' } });
  }
  return { ok: true, items, skipped };
}

// Saves each planned class through the existing save_class_session function. Failures do not stop the others; planning again skips what was created.
export async function createRepeats(academy: string, items: RepeatItem[], timezone: string, save: (a: string, d: ClassDraft, tz: string) => Promise<unknown>): Promise<{ created: number; failed: number; firstError: string | null }> {
  let created = 0, failed = 0, firstError: string | null = null;
  for (const it of items) {
    try { await save(academy, it.draft, timezone); created++; }
    catch (e) { failed++; firstError ??= e instanceof Error && e.message ? e.message : 'Could not save a class.'; }
  }
  return { created, failed, firstError };
}

// A preview belongs to the exact rule it was made from. Any change to the rule makes it stale: the coach must preview again before Create.
export const repeatKey = (i: RepeatInput) => JSON.stringify([i.batch, i.startDate, i.startTime, i.endTime, i.room.trim(), i.weeks]);
export const previewMatches = (previewKey: string | null, i: RepeatInput) => previewKey !== null && previewKey === repeatKey(i);
