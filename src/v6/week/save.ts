// V6-ACT-34: the confirmed week becomes real batches and weekly classes, through the existing roster and class services.
// Every id is worked out from what is saved, so a double tap, a retry or a second phone repeats the same writes and copies nothing.
import { planWeekdays, DEFAULT_WEEKS } from '../../classes/repeat';
import { localParts, type ClassDraft } from '../../classes/model';
import { always } from '../../ui/v6/still';
import { classRows, nameKey, rowKey, weekCounts, DAYS, type Day, type Sitting } from './week';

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
/** A class that has already ended today: the weekday, and the date of its first class. */
export type StartsLater = { day: Day; date: string };
/** A weekly sitting that was not there before this save and is now. day: 0 Monday to 6 Sunday. */
export type Created = { batch: string; day: number; start: string; way?: Sitting['way']; /** Begun by an earlier save. */ late?: true };
/** `real`: the sittings asked for that are classes now, with all their weeks, new or there already. `partly`: some of their weeks are there and some are still missing; saving again makes just those. `stopped`: the coach went back before every sitting had begun; the rest was not touched. */
export type SaveResult = { real?: Sitting[]; partly?: Sitting[]; /** No date for it in all the weeks, only holidays: nothing was made of it (QA-DEF-14992). */ holiday?: Sitting[]; /** Its first write failed and nobody could look whether it arrived all the same (QA-DEF-14996). */ unseen?: Sitting[]; stopped?: true; /** Only what this save made or finished (`owed`): a class the coach had already is not in it, also when weeks were added to it (V6-R-57). */ created?: Created[];  classes: number; sessions: number; failed: number; error: unknown; startsLater?: StartsLater | null; /** Every class asked for was there already: nothing was written (QA-DEF-14602). */ nothingNew?: true; /** The coach had left before anything was written: nothing was. */ left?: true; /** Students put in a class by this save. */ grouped?: { name: string; count: number } };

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

/** `fresh`: nothing of it is there yet. */
type Begin = (sitting: Sitting, fresh: boolean) => void;
async function write(academy: string, timezone: string, week: readonly Sitting[], deps: SaveDeps, byHand: boolean, still: () => boolean, go: () => boolean, begin: Begin, into?: string): Promise<SaveResult> {
  const now = deps.now(), today = localParts(now.toISOString(), timezone).date;
  const read = () => deps.sessionsFrom(new Date(now.getTime() - 86_400_000).toISOString());
  const [batches, sessions, holidays] = await Promise.all([
    deps.batches(), read(), deps.holidays().catch(() => [] as string[]),
  ]);
  if (!still()) return { ...weekCounts(week), failed: 0, error: null, left: true };
  const have = new Set(sessions.map(s => s.id)), slot = (batch: string, date: string, start: string) => `${batch}|${(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7}|${start}`, made = new Set<string>();
  const old = new Set(sessions.map(s => { const at = localParts(s.starts_at, timezone); return slot(s.batch_id, at.date, at.time.slice(0, 5)); }));
  let failed = 0, error: unknown = null;
  const fail = (e: unknown) => { failed++; error ??= e; };
  // One sitting (a class name on one weekday at one hour) is made as a whole: its group first, then its weeks in the order of their dates. A coach who goes back stops only what has not begun (F1).
  // It is made when its last week is there: the weekly top-up cannot be left to finish it, as it takes the shorter of two hours of one class and weekday for a time that was replaced (S2-1).
  type Job = { sittings: Sitting[]; slot: string; key: string; drafts: ClassDraft[]; done: boolean; off: boolean; tried?: true };
  const ids = new Map<string, string>(), groups = new Map<string, () => Promise<boolean>>(), jobs: Job[] = [], queued = new Set<string>();
  const nowTime = localParts(now.toISOString(), timezone).time, weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
  let startsLater: StartsLater | null = null;
  for (const row of classRows(week)) {
    const key = nameKey(row.name);
    if (!ids.has(key)) {
      const same = batches.filter(b => nameKey(b.name) === key), live = same.find(b => !b.archived_at), id = live?.id ?? stableId(academy, 'batch', key, same.length); ids.set(key, id);
      let asked: Promise<boolean> | null = live ? Promise.resolve(true) : null;
      groups.set(key, () => asked ??= deps.saveBatch(id, row.name).then(() => true, e => { fail(e); return false; }));
    }
    const batch = ids.get(key)!, plan = planWeekdays({ batch, days: row.days.map(d => (DAYS.indexOf(d) + 1) % 7), from: today, until: addDays(today, DEFAULT_WEEKS * 7 - 1), startTime: row.start, endTime: row.end, room: row.place ?? '' },
      { timezone, existing: sessions, holidayDates: holidays, publicHolidays: 'taught', newId: () => '' });
    if (!plan.ok) { fail(new Error(plan.reason)); continue; }
    const drafts: ClassDraft[] = []; let gap: ClassDraft | null = null;
    for (const item of plan.items) {
      const id = stableId(academy, 'class', batch, item.date, row.start);
      if (have.has(id)) old.add(slot(batch, item.date, row.start)); // also when it was moved to another day
      const past = item.date === today && row.end <= nowTime; // one that runs now is made: the coach who sets up during it stands in it (P377)
      if (past) { const first = plan.items.find(i => i.date > today && weekday(i.date) === weekday(today)); if (first) startsLater ??= { day: DAYS[(weekday(today) + 6) % 7], date: first.date }; }
      if (past || queued.has(id)) continue;
      if (!have.has(id)) { queued.add(id); drafts.push({ ...item.draft, id }); } else gap ??= item.draft;
    }
    // The class of this date was moved away and nothing else of the row is new: a coach who adds it by hand means that empty date (the nearest). Confirming a week again leaves moved classes moved.
    if (byHand && gap && !drafts.length) { let n = 1, id = ''; do id = stableId(academy, 'class', batch, (gap as ClassDraft).startDate, row.start, 'again', n++); while (have.has(id)); drafts.push({ ...(gap as ClassDraft), id }); }
    for (const d of row.days) jobs.push({ sittings: week.filter(s => s.day === d && rowKey(s) === row.key), slot: `${batch}|${DAYS.indexOf(d)}|${row.start}`, key, drafts: drafts.filter(x => DAYS[(weekday(x.startDate) + 6) % 7] === d).sort((x, y) => x.startDate.localeCompare(y.startDate)), done: false, off: plan.skipped.some(x => x.reason === 'holiday' && DAYS[(weekday(x.date) + 6) % 7] === d) });
  }
  // "Tell us when you teach and we group everyone": students added before any class go into the first class said, as soon as that class is there, so also when the coach goes back.
  let grouped: SaveResult['grouped'], putIn: Promise<void> | null = null;
  // `into`: the first class said, when that was in an earlier save that failed (backlog A6). It may be there already, or not at all yet: then they wait for it.
  for (const j of jobs) j.off &&= !j.drafts.length && !old.has(j.slot);
  const only = into && jobs.some(j => j.key === nameKey(into)) && jobs.every(j => j.off || j.key !== nameKey(into)); // holidays on every date of it: they do not wait for that (P316, W2)
  const first = into && !only ? { name: into } : week.find(s => jobs.some(j => !j.off && j.sittings.includes(s))) ?? week[0] ?? { name: '' }, firstKey = nameKey(first.name), home = ids.get(firstKey) ?? batches.find(b => !b.archived_at && nameKey(b.name) === firstKey)?.id, group = async () => {
    if (!deps.ungrouped || !deps.enrol) return;
    try { const waiting = await deps.ungrouped(); if (waiting.length) { await deps.enrol(home!, waiting); grouped = { name: first.name, count: waiting.length }; } }
    catch (e) { fail(e); }
  };
  let stopped = false; for (const j of jobs) j.done = !j.drafts.length && old.has(j.slot);
  await inTurns(jobs, 6, async job => {
    if (job.off) return; if (stopped || !go()) { stopped = true; return; }
    job.sittings.forEach(s => begin(s, !old.has(job.slot))); if (!await groups.get(job.key)!()) return;
    if (job.key === firstKey) putIn ??= group();
    for (const d of job.drafts) try { job.tried = true; await deps.saveClass(d); made.add(job.slot); } catch (e) { fail(e); return; }
    job.done = true;
  });
  if (!stopped && home && !ids.has(firstKey) && jobs.some(j => j.done)) putIn ??= group();
  await putIn;
  // The answer of a write can be lost after it arrived: the schedule tells whether the class was begun.
  const lost = jobs.filter(j => j.tried && !j.done && !made.has(j.slot) && !old.has(j.slot)), unseen: Sitting[] = [];
  if (lost.length) try { const there = new Set((await read()).map(s => s.id)); for (const j of lost) if (j.drafts.some(d => there.has(d.id))) made.add(j.slot); } catch { unseen.push(...lost.flatMap(j => j.sittings)); }
  const holiday = jobs.filter(j => j.off).flatMap(j => j.sittings);
  const fresh = (j: Job) => j.sittings.some(x => x.owed) || made.has(j.slot) && !old.has(j.slot);
  const created = jobs.flatMap(j => { const [batch, day, start] = j.slot.split('|'), way = j.sittings[0]?.way; return j.done && fresh(j) ? [{ batch, day: Number(day), start, ...(way ? { way } : {}), ...(j.sittings.some(x => x.owed) ? { late: true as const } : {}) }] : []; });
  return { ...weekCounts(week.filter(s => !holiday.includes(s))), failed, error, startsLater, created, ...(holiday.length ? { holiday } : {}), ...(unseen.length ? { unseen } : {}), real: jobs.filter(j => j.done).flatMap(j => j.sittings), partly: jobs.filter(j => !j.done && (old.has(j.slot) || made.has(j.slot))).flatMap(j => fresh(j) ? j.sittings.map(x => ({ ...x, owed: true as const })) : j.sittings), ...(stopped ? { stopped: true as const } : {}), ...(jobs.some(j => j.drafts.length) || failed || holiday.length ? {} : { nothingNew: true as const }), ...(grouped ? { grouped } : {}) };
}

/** Nothing is written: `real` and `partly` tell what is there of these sittings, `created` which of those made are still to be told of. */
export const lookWeek = (academy: string, timezone: string, week: readonly Sitting[], deps: SaveDeps) => write(academy, timezone, week, deps, false, always, () => false, () => undefined);
const running = new Map<string, { job: Promise<SaveResult>; asks: (() => boolean)[]; goes: (() => boolean)[] }>();
export function saveWeek(academy: string, timezone: string, week: readonly Sitting[], deps: SaveDeps, { byHand = false, still = always, go = always, begin = () => undefined, into }: { /** The class that waiting students go into; else the first of this week. */ into?: string; /** Asked before each sitting begins: false once the coach has gone back. */ go?: () => boolean; /** Told of each sitting that begins now. */ begin?: Begin; /** Asked once, before the first write: is the coach still there? */ still?: () => boolean; /** Added with "Add a class", not confirmed as a week. */ byHand?: boolean } = {}): Promise<SaveResult> {
  const key = stableId(academy, JSON.stringify(week), String(byHand));
  // Cancelled, and the same class added again while the first press still reads: the job goes on while one of the presses still wants it (P306).
  const busy = running.get(key); if (busy) { busy.asks.push(still); busy.goes.push(go); return busy.job; }
  const asks = [still], goes = [go], job = write(academy, timezone, week, deps, byHand, () => asks.some(here => here()), () => goes.some(on => on()), begin, into).finally(() => running.delete(key));
  running.set(key, { job, asks, goes });
  return job;
}
