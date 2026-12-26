// V6 "tell us once" (P280 finding 8): the weekly classes are kept eight weeks ahead. No weekly rule is stored anywhere, so it is read from
// the classes themselves: the week flow gives each one an id worked out from class, date and time (save.ts), and only those count.
//   * A date whose id already exists is never written again, so a cancelled date stays cancelled and a moved one stays moved.
//   * A class moved once, or added another way, does not match its id and never becomes a new weekly class.
//   * When a day of a class gets a new time, the old time is the one that stopped further back, and it is left to run out.
//   * An archived class stops. The same ids on every phone mean two phones write the same rows, not two.
import { planWeekdays, DEFAULT_WEEKS } from '../../classes/repeat';
import { localParts, type ClassDraft } from '../../classes/model';
import { stableId, type SaveDeps } from './save';

export type TopUpDeps = Pick<SaveDeps, 'now' | 'batches' | 'holidays' | 'saveClass'> & {
  /** Every class of the academy from this moment on, whatever its status. */
  sessionsBetween(fromIso: string): Promise<{ id: string; batch_id: string; starts_at: string; ends_at: string; room?: string | null }[]>;
};
/** How far back the weekly pattern is still read: a coach may stay away for this long and find it carried on. */
const LOOK_BACK_DAYS = 120;
const day = 86_400_000;
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * day).toISOString().slice(0, 10);
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export async function topUpWeek(academy: string, timezone: string, deps: TopUpDeps): Promise<{ added: number; failed: number }> {
  const now = deps.now(), here = localParts(now.toISOString(), timezone), today = here.date, target = addDays(today, DEFAULT_WEEKS * 7 - 1);
  const [batches, sessions, holidays] = await Promise.all([
    deps.batches(), deps.sessionsBetween(new Date(now.getTime() - LOOK_BACK_DAYS * day).toISOString()), deps.holidays().catch(() => [] as string[]),
  ]);
  const live = new Set(batches.filter(b => !b.archived_at).map(b => b.id)), ids = new Set(sessions.map(s => s.id));
  type Slot = { batch: string; weekday: number; start: string; end: string; first: string; last: string; room: string };
  const slots = new Map<string, Slot>();
  for (const s of sessions) {
    if (!live.has(s.batch_id)) continue;
    const from = localParts(s.starts_at, timezone);
    if (s.id !== stableId(academy, 'class', s.batch_id, from.date, from.time)) continue;
    const key = `${s.batch_id}|${weekday(from.date)}|${from.time}`, end = localParts(s.ends_at, timezone).time, slot = slots.get(key);
    if (!slot) slots.set(key, { batch: s.batch_id, weekday: weekday(from.date), start: from.time, end, first: from.date, last: from.date, room: s.room ?? '' });
    else { if (from.date < slot.first) slot.first = from.date; if (from.date > slot.last) { slot.last = from.date; slot.end = end; slot.room = s.room ?? ''; } }
  }
  // How far each slot has been written, counting dates since moved elsewhere (they keep their id).
  for (const slot of slots.values()) for (let d = addDays(slot.last, 7); d <= target; d = addDays(d, 7)) if (ids.has(stableId(academy, 'class', slot.batch, d, slot.start))) slot.last = d;
  const newest = new Map<string, string>();
  for (const s of slots.values()) { const k = `${s.batch}|${s.weekday}`; if (s.last > (newest.get(k) ?? '')) newest.set(k, s.last); }

  const drafts: ClassDraft[] = [];
  for (const s of slots.values()) {
    if (s.last < addDays(newest.get(`${s.batch}|${s.weekday}`)!, -6)) continue; // replaced by a newer time
    const from = s.last >= today ? addDays(s.last, 1) : today;
    if (from > target) continue;
    const plan = planWeekdays({ batch: s.batch, days: [s.weekday], from, until: target, startTime: s.start, endTime: s.end, room: s.room }, { timezone, existing: sessions, holidayDates: holidays, publicHolidays: 'taught', newId: () => '' });
    if (!plan.ok) continue;
    for (const item of plan.items) {
      const id = stableId(academy, 'class', s.batch, item.date, s.start);
      if (!ids.has(id) && !(item.date === today && s.start <= here.time)) drafts.push({ ...item.draft, id });
    }
  }
  let added = 0, failed = 0; const over = new Set<string>(), group = (d: ClassDraft) => `${d.batch}|${weekday(d.startDate)}`;
  // One after another and in date order: if the line drops, the next run carries on from the last date written. A class that is refused stops its own weekday, with its other hours there, or one of them would look replaced; the rest go on (QA-DEF-14990).
  for (const draft of drafts.sort((a, b) => a.startDate.localeCompare(b.startDate))) {
    if (over.has(group(draft))) continue;
    try { await deps.saveClass(draft); added++; } catch { failed++; over.add(group(draft)); }
  }
  return { added, failed };
}
