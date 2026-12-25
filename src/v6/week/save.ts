// V6-ACT-34: the confirmed week becomes real batches and weekly classes, through the existing roster and class services.
// Every id is worked out from what is saved, so a double tap, a retry or a second phone repeats the same writes and copies nothing.
import { planWeekdays, DEFAULT_WEEKS } from '../../classes/repeat';
import { localParts, type ClassDraft } from '../../classes/model';
import { always } from '../../ui/v6/still';
import { classRows, nameKey, weekCounts, DAYS, type Day, type Sitting } from './week';

export type SaveDeps = {
  now(): Date;
  batches(): Promise<{ id: string; name: string; archived_at: string | null }[]>;
  sessionsFrom(iso: string): Promise<{ id: string; batch_id: string; starts_at: string; ends_at?: string; status?: string }[]>;
  holidays(): Promise<string[]>;
  saveBatch(id: string, name: string): Promise<void>;
  saveClass(draft: ClassDraft): Promise<void>;
  /** Students waiting to be put in a class: only while nobody is in any class yet (else none, so no student is ever moved). */
  ungrouped?(): Promise<string[]>;
  enrol?(batch: string, students: string[]): Promise<void>;
};
/** A class whose hour has already gone today: the weekday, and the date of its first class. */
export type StartsLater = { day: Day; date: string };
/** A weekly sitting that was not there before this save and is now. day: 0 Monday to 6 Sunday. */
export type Created = { batch: string; day: number; start: string; way?: Sitting['way'] };
export type SaveResult = { /** Only what this save made: a class the coach had already is not in it, also when weeks were added to it (V6-R-57). */ created?: Created[];  classes: number; sessions: number; failed: number; error: unknown; startsLater?: StartsLater | null; /** Every class asked for was there already: nothing was written (QA-DEF-14602). */ nothingNew?: true; /** The coach had left before anything was written: nothing was. */ left?: true; /** Students put in a class by this save. */ grouped?: { name: string; count: number } };

/** A UUID that is always the same for the same parts (cyrb128; identity, not secrecy). */
export function stableId(...parts: (string | number)[]): string {
  const text = parts.join('\u0001');
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < text.length; i++) {
    const k = text.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  const x = [h1 ^ h2 ^ h3 ^ h4, h2 ^ h1, h3 ^ h1, h4 ^ h1].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-4${x.slice(13, 16)}-8${x.slice(17, 20)}-${x.slice(20)}`;
}
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

async function inTurns<T>(list: T[], width: number, run: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(width, list.length) }, async () => { while (next < list.length) await run(list[next++]); }));
}

async function write(academy: string, timezone: string, week: readonly Sitting[], deps: SaveDeps, byHand: boolean, still: () => boolean): Promise<SaveResult> {
  const now = deps.now(), today = localParts(now.toISOString(), timezone).date;
  const [batches, sessions, holidays] = await Promise.all([
    deps.batches(), deps.sessionsFrom(new Date(now.getTime() - 86_400_000).toISOString()), deps.holidays().catch(() => [] as string[]),
  ]);
  if (!still()) return { ...weekCounts(week), failed: 0, error: null, left: true };
  const have = new Set(sessions.map(s => s.id)), slot = (batch: string, date: string, start: string) => `${batch}|${(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7}|${start}`, made = new Set<string>();
  const old = new Set(sessions.map(s => { const at = localParts(s.starts_at, timezone); return slot(s.batch_id, at.date, at.time.slice(0, 5)); }));
  let failed = 0, error: unknown = null;
  const fail = (e: unknown) => { failed++; error ??= e; };
  const ids = new Map<string, string | null>();
  const drafts: ClassDraft[] = [], nowTime = localParts(now.toISOString(), timezone).time, weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
  let startsLater: StartsLater | null = null;
  for (const row of classRows(week)) {
    const key = nameKey(row.name);
    if (!ids.has(key)) {
      const same = batches.filter(b => nameKey(b.name) === key), live = same.find(b => !b.archived_at);
      let id: string | null = live?.id ?? stableId(academy, 'batch', key, same.length);
      if (!live) { try { await deps.saveBatch(id, row.name); } catch (e) { fail(e); id = null; } }
      ids.set(key, id);
    }
    const batch = ids.get(key); if (!batch) continue;
    const plan = planWeekdays({ batch, days: row.days.map(d => (DAYS.indexOf(d) + 1) % 7), from: today, until: addDays(today, DEFAULT_WEEKS * 7 - 1), startTime: row.start, endTime: row.end, room: row.place ?? '' },
      { timezone, existing: sessions, holidayDates: holidays, publicHolidays: 'taught', newId: () => '' });
    if (!plan.ok) { fail(new Error(plan.reason)); continue; }
    const before = drafts.length; let gap: ClassDraft | null = null;
    for (const item of plan.items) {
      const id = stableId(academy, 'class', batch, item.date, row.start);
      if (have.has(id)) old.add(slot(batch, item.date, row.start)); // also when it was moved to another day
      const past = item.date === today && row.start <= nowTime;
      if (past) { const first = plan.items.find(i => i.date > today && weekday(i.date) === weekday(today)); if (first) startsLater ??= { day: DAYS[(weekday(today) + 6) % 7], date: first.date }; }
      if (past) continue;
      if (!have.has(id)) drafts.push({ ...item.draft, id }); else gap ??= item.draft;
    }
    // The class of this date was moved away and nothing else of the row is new: a coach who adds it by hand means that empty date (the nearest). Confirming a week again leaves moved classes moved.
    if (byHand && gap && drafts.length === before) { let n = 1, id = ''; do id = stableId(academy, 'class', batch, (gap as ClassDraft).startDate, row.start, 'again', n++); while (have.has(id)); drafts.push({ ...(gap as ClassDraft), id }); }
  }
  await inTurns(drafts, 6, async d => { try { await deps.saveClass(d); made.add(slot(d.batch, d.startDate, d.startTime)); } catch (e) { fail(e); } });
  // "Tell us when you teach and we group everyone": students added before any class go into the first class said.
  let grouped: SaveResult['grouped'];
  const first = week[0], into = first && ids.get(nameKey(first.name));
  if (into && deps.ungrouped && deps.enrol) {
    try { const waiting = await deps.ungrouped(); if (waiting.length) { await deps.enrol(into, waiting); grouped = { name: first.name, count: waiting.length }; } }
    catch (e) { fail(e); }
  }
  const created = classRows(week).flatMap(r => r.days.flatMap(d => { const batch = ids.get(nameKey(r.name)), day = DAYS.indexOf(d), key = `${batch}|${day}|${r.start}`, way = week.find(s => s.day === d && s.start === r.start && nameKey(s.name) === nameKey(r.name))?.way;
    return batch && made.has(key) && !old.has(key) ? [{ batch, day, start: r.start, ...(way ? { way } : {}) }] : []; }));
  return { ...weekCounts(week), failed, error, startsLater, created, ...(drafts.length || failed ? {} : { nothingNew: true as const }), ...(grouped ? { grouped } : {}) };
}

const running = new Map<string, { job: Promise<SaveResult>; asks: (() => boolean)[] }>();
export function saveWeek(academy: string, timezone: string, week: readonly Sitting[], deps: SaveDeps, { byHand = false, still = always }: { /** Asked once, before the first write: is the coach still there? */ still?: () => boolean; /** Added with "Add a class", not confirmed as a week. */ byHand?: boolean } = {}): Promise<SaveResult> {
  const key = stableId(academy, JSON.stringify(week), String(byHand));
  // Cancelled, and the same class added again while the first press still reads: the job goes on while one of the presses still wants it (P306).
  const busy = running.get(key); if (busy) { busy.asks.push(still); return busy.job; }
  const asks = [still], job = write(academy, timezone, week, deps, byHand, () => asks.some(here => here())).finally(() => running.delete(key));
  running.set(key, { job, asks });
  return job;
}
