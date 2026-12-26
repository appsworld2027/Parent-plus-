// V6 "tell us once" (P280 finding 8): the weekly classes are kept eight weeks ahead. No weekly rule is stored anywhere, so it is read from
// the classes themselves: the week flow gives each one an id worked out from class, date and time (save.ts), and only those count.
//   * A date whose id already exists is never written again, so a cancelled date stays cancelled and a moved one stays moved.
//   * A class moved once, or added another way, does not match its id and never becomes a new weekly class.
//   * When a day of a class gets a new time, the old time is the one that stopped two weeks or more further back, and it is left to run out.
//     One week further back is an hour whose last write was refused or lost: it carries on (P316, W3).
//   * An archived class stops. The same ids on every phone mean two phones write the same rows, not two.
import { planWeekdays, DEFAULT_WEEKS } from '../../classes/repeat';
import { localParts, type ClassDraft } from '../../classes/model';
import { stableId, type SaveDeps } from './save';
import { DAYS, nameKey, type Sitting } from './week';

export type TopUpDeps = Pick<SaveDeps, 'now' | 'batches' | 'holidays' | 'saveClass'> & {
  /** Every class of the academy from this moment on, whatever its status. */
  sessionsBetween(fromIso: string): Promise<{ id: string; batch_id: string; starts_at: string; ends_at: string; room?: string | null }[]>;
};
/** How far back the weekly pattern is still read: a coach may stay away for this long and find it carried on. */
const LOOK_BACK_DAYS = 120;
const day = 86_400_000;
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * day).toISOString().slice(0, 10);
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export async function topUpWeek(academy: string, timezone: string, deps: TopUpDeps, /** Begun by a save that broke off: Your week says so, and its Confirm makes the rest. */ unfinished: readonly Sitting[] = []): Promise<{ added: number; failed: number }> {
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
  const beside = (a: Slot) => [...slots.values()].filter(b => b !== a && b.batch === a.batch && b.weekday === a.weekday);
  // Given later than the other: only such an hour can have replaced it. How far back the older one goes may lie before what is read.
  const read = addDays(today, 7 - LOOK_BACK_DAYS), later = (b: Slot, a: Slot) => a.first <= read || b.first > addDays(a.first, 6);
  // Two hours given together differ only when one of them is refused; after eight weeks of that it has ended.
  const replaced = (a: Slot) => beside(a).some(b => b.last > addDays(a.last, 13) && (later(b, a) || b.last > addDays(a.last, 7 * DEFAULT_WEEKS)));

  const nameOf = new Map(batches.map(b => [b.id, nameKey(b.name)])), open = new Set(unfinished.map(s => `${nameKey(s.name)}|${(DAYS.indexOf(s.day) + 1) % 7}|${s.start}`));
  const drafts: { draft: ClassDraft; slot: Slot }[] = [];
  for (const s of slots.values()) {
    if (replaced(s) || open.has(`${nameOf.get(s.batch)}|${s.weekday}|${s.start}`)) continue;
    const from = s.last >= today ? addDays(s.last, 1) : today;
    if (from > target) continue;
    const plan = planWeekdays({ batch: s.batch, days: [s.weekday], from, until: target, startTime: s.start, endTime: s.end, room: s.room }, { timezone, existing: sessions, holidayDates: holidays, publicHolidays: 'taught', newId: () => '' });
    if (!plan.ok) continue;
    for (const item of plan.items) {
      const id = stableId(academy, 'class', s.batch, item.date, s.start);
      if (!ids.has(id) && !(item.date === today && s.start <= here.time)) drafts.push({ draft: { ...item.draft, id }, slot: s });
    }
  }
  let added = 0, failed = 0; const over = new Set<Slot>();
  // One after another and in date order: if the line drops, the next run carries on from the last date written. An hour that is refused stops, and with it an hour given later on the same day of that class, which would make it look replaced, as long as it has weeks left; the rest go on (QA-DEF-14990).
  for (const { draft, slot } of drafts.sort((a, b) => a.draft.startDate.localeCompare(b.draft.startDate))) {
    if (over.has(slot)) continue;
    try { await deps.saveClass(draft); added++; } catch { failed++; over.add(slot); if (slot.last >= today) beside(slot).filter(b => later(b, slot)).forEach(b => over.add(b)); }
  }
  return { added, failed };
}
