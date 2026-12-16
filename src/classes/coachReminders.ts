// V4+ 15.07: opt-in coach reminders (prototype `notifications` screen; D-V4P-L7-02). Three toggles, ALL OFF until the coach turns them on, stored on this
// device only. dueReminders is a pure function of what the app already has; the text names the batch and a time or a count, never a child or a family.
// Delivery is in-app (a notice while the app is open). A scheduled push is NOT built: it needs a hosted job, so 15.07 stays Partial.
import { classesLine, draftsLine, wrapUp } from '../today/wrapUp';
import { localParts, type ClassSession } from './model';

export type CoachReminders = { beforeClass: boolean; endOfDay: boolean; holiday: boolean };
export const DEFAULT_REMINDERS: CoachReminders = { beforeClass: false, endOfDay: false, holiday: false };
export type ReminderKV = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void>; removeItem: (k: string) => Promise<void> };
export const remindersKey = (academy: string) => `coachreminders:v1:${academy}`;

export async function loadReminders(kv: ReminderKV, academy: string): Promise<CoachReminders> {
  try {
    const raw = await kv.getItem(remindersKey(academy));
    if (!raw) return { ...DEFAULT_REMINDERS };
    const v = JSON.parse(raw) as Partial<Record<keyof CoachReminders, unknown>>;
    return { beforeClass: v.beforeClass === true, endOfDay: v.endOfDay === true, holiday: v.holiday === true };
  } catch { return { ...DEFAULT_REMINDERS }; }
}
export async function saveReminders(kv: ReminderKV, academy: string, r: CoachReminders): Promise<{ ok: true } | { ok: false; error: string }> {
  try { await kv.setItem(remindersKey(academy), JSON.stringify({ beforeClass: r.beforeClass, endOfDay: r.endOfDay, holiday: r.holiday })); return { ok: true }; }
  catch { return { ok: false, error: 'Could not save your reminder choices. Try again.' }; }
}

export type DueReminder = { kind: 'beforeClass' | 'endOfDay' | 'holiday'; key: string; text: string };
const LEAD_MS = 30 * 60_000, EVENING_FROM = '18:00';
type Input = { sessions: ClassSession[]; now: Date; timezone: string; holidayDates: string[]; batchNames: Record<string, string>; drafts?: number };
export function dueReminders(on: CoachReminders, i: Input): DueReminder[] {
  const out: DueReminder[] = [];
  const today = localParts(i.now.toISOString(), i.timezone);
  const todays = i.sessions.filter(s => s.status !== 'cancelled' && localParts(s.starts_at, i.timezone).date === today.date);
  if (on.beforeClass) {
    for (const s of i.sessions) {
      const gap = Date.parse(s.starts_at) - i.now.getTime();
      if (s.status === 'scheduled' && gap > 0 && gap <= LEAD_MS) out.push({ kind: 'beforeClass', key: `beforeClass:${s.id}`, text: `${i.batchNames[s.batch_id] ?? 'Your class'} starts at ${localParts(s.starts_at, i.timezone).time}.` });
    }
  }
  if (on.endOfDay && today.time >= EVENING_FROM) {
    const w = wrapUp(i.sessions, i.drafts ?? 0, i.timezone, i.now);
    const parts = [w.classesNeedingAttendance ? `${classesLine(w.classesNeedingAttendance)}.` : '', w.feedbackDrafts ? `${draftsLine(w.feedbackDrafts)}.` : ''].filter(Boolean);
    if (parts.length) out.push({ kind: 'endOfDay', key: `endOfDay:${today.date}`, text: parts.join(' ') });
  }
  if (on.holiday && todays.length && i.holidayDates.includes(today.date)) out.push({ kind: 'holiday', key: `holiday:${today.date}`, text: 'You have a class today and it is on your holiday list.' });
  return out;
}

// In-app notice support (device only). A dismissed reminder stays dismissed on this device; the keys carry the session id or the date, so a new class or a new day is a new notice.
export const dismissedKey = (academy: string) => `coachreminders:dismissed:v1:${academy}`;
export async function loadDismissed(kv: ReminderKV, academy: string): Promise<string[]> {
  try { const v = JSON.parse((await kv.getItem(dismissedKey(academy))) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; }
  catch { return []; }
}
export async function saveDismissed(kv: ReminderKV, academy: string, keys: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  try { await kv.setItem(dismissedKey(academy), JSON.stringify(keys.slice(-200))); return { ok: true }; }
  catch { return { ok: false, error: 'Could not save that on this device.' }; }
}
// Every notice gives one next action: where it takes the coach.
export function reminderAction(kind: DueReminder['kind']): { label: string; screen: 'Schedule' } {
  return kind === 'beforeClass' ? { label: 'Open schedule', screen: 'Schedule' } : kind === 'endOfDay' ? { label: 'Wrap up today', screen: 'Schedule' } : { label: 'Review schedule', screen: 'Schedule' };
}
