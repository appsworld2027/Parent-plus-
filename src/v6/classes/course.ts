// The way of one class through its course: which week it is in, which month comes when, and which lesson stands at each of its dates. Every screen gets its lesson here, through picked.ts. Pure.
// How it works: each class date has a place (week of the course, and which class of that week). Every place has a lesson, worked out without looking at how many classes a week has, so one date that is added,
// moved or called off leaves the others alone. Then the dates are walked in the order they are taught: a lesson that was saved or taught stands, and one that would come twice running gives way.
import { localParts } from '../../classes/model';
import { BUILDS_ON, FIRST_LESSONS, needsOf, safeCourse, waitsFor, type AgeBand, type ExpertisePack } from '../../curriculum/lessons';
import { stableId } from '../week/stableId';
import { bandFor, monthsFor, type BandRows, type Month } from './month';

/** One approval of a course: when, and the weeks parents were given with the names of their lessons. */
export type Approved = { at: string; weeks: { name: string; lessons: string[] }[] };
export type FactRows = BandRows & {
  timezone: string; /** Tells a weekly class from one added by hand, and where a moved one stood (src/v6/week/save.ts). */ academy?: string; sessions: { id: string; batch_id: string; starts_at: string; ends_at?: string; status?: string }[];
  /** `sessions` begins here: an older class of the group may exist. Left out: these are all. */ since?: string; /** The moment the rows were read. */ now?: string; /** The coach's way of teaching ("Make it fit your style"). */ style?: string;
  /** What was said about kit; a class without an answer has none. */ kit?: { batch_id: string; item: string; have: boolean }[]; /** The database can keep an answer about kit. */ asks?: boolean; /** What was said about kit could not be read. */ unread?: boolean;
  /** By class: the subjects of the coach who teaches it, so that everyone who looks at it sees the same lesson. */ subjects?: Record<string, string[]>;
  /** By class: when its first course was confirmed, and the week names parents read now. */ started?: Record<string, string>; weeks?: Record<string, string[]>;
  /** By class: every approval of a course, oldest first. Where it is not known, `started` and `weeks` stand for it. */ months?: Record<string, Approved[]>;
  /** By class: its very first date, and its first one after the course was approved. */ first?: Record<string, string>; from?: Record<string, string>; /** By class date: the lesson that is saved for it, or was taught; empty where only the coach's own words are saved. */ taught?: Record<string, { pack: string; lesson: string; /** When it was saved. */ at?: string }>;
};
/** One date of a class. `pre`: before the course was confirmed, where confirming began a new count. */
type Stop = { id: string; at: number; end: boolean; week: number; slot: number; pre: boolean; off: boolean; /** It began before the course was approved, in the seven days that count with it. */ early?: true; saved?: { pack: string; lesson: string }; /** What is saved for it is from before the course was approved last: the class gets its lesson of the course. */ old?: true; /** Its place, and the classes a week, as they were while nobody had approved the course. */ plain?: { week: number; slot: number; perWeek: number } };
type Given = { block: number; weeks: Approved['weeks'] };
export type ClassFacts = {
  course: string; specialisation?: string; ageBand?: AgeBand; equipment?: string[]; /** Kit the coach said it does not have. */ lacks?: string[]; /** What was said about kit could not be read. */ unread?: true; style?: string;
  /** The week of the course (from 0), and which class of that week it is. */ week: number; slot: number;
  /** Every date of the class, in the order of teaching, and which one this is. */ way?: readonly Stop[]; at?: number; /** For a class as a whole: how many of its dates are over. */ over?: number; /** Months parents were given: `block` 0 is weeks 1 to 4. */ given?: Given[]; /** The month it is in now. */ block?: number; /** How many classes its weeks usually have. */ perWeek?: number;
};
export const what = (f: ClassFacts) => ({ specialisation: f.specialisation, ageBand: f.ageBand, equipment: f.equipment, lacks: f.lacks });
/** A course in which some lessons wait for others. */
const ordered = (pack: ExpertisePack) => !!FIRST_LESSONS[pack.code] || !!BUILDS_ON[pack.code];
/** The same with the lessons the class has had, for a course in which some must come first (skating: kit check, falling, stopping). Every question about what may be shown asks with this. */
export const about = (pack: ExpertisePack, f: ClassFacts) => (ordered(pack) ? { ...what(f), taught: hadBefore(pack, f) } : what(f));
/** Everything of the course this class may be shown. */
export const offeredTo = (pack: ExpertisePack, f: ClassFacts): ExpertisePack => courseFor(pack, f, ordered(pack) ? hadBefore(pack, f) : undefined);
/** Its lessons and months, whatever came before; the walk below keeps the order. */
function courseFor(pack: ExpertisePack, f: ClassFacts, taught?: readonly string[]): ExpertisePack {
  const had = taught && [...new Set(taught)].sort(), known = offers.get(pack) ?? offers.set(pack, new Map()).get(pack)!, key = JSON.stringify([what(f), had]), before = known.get(key); if (before) return before; const now = safeCourse(pack, { ...what(f), ...(had ? { taught: had } : {}) }); known.set(key, now); return now;
}
const offers = new WeakMap<ExpertisePack, Map<string, ExpertisePack>>();

const DAY = 86_400_000, EPOCH = Date.UTC(2024, 0, 1) / DAY /* a Monday: the count where the first class is not known */, MOST = 5;
const dayOf = (iso: string | number, tz: string) => Date.parse(`${localParts(new Date(iso).toISOString(), tz).date}T00:00:00Z`) / DAY;
const dateOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

// Where each date of a class stands -------------------------------------------------------------------------------------------
/** Where a class stood before it was moved: its id says so. null: it is no weekly class. */
const stood = new Map<string, number | null>();
function planned(academy: string, batch: string, s: { id: string; starts_at: string }, times: readonly string[], tz: string): number | null {
  const day = dayOf(s.starts_at, tz), key = `${s.id}|${times.join()}`; if (stood.has(key)) return stood.get(key)!;
  let found: number | null = null; for (let away = 0; away <= 70 && found === null; away++) for (const d of away ? [day - away, day + away] : [day]) if (times.some(t => stableId(academy, 'class', batch, dateOf(d), t) === s.id)) { found = d; break; }
  stood.set(key, found); return found;
}
type Way = { stops: Stop[]; given: Given[]; origin: number | null; perWeek: number };
const ways = new WeakMap<FactRows, Map<string, Way>>();
/** What is saved for a class to come stands only if it was saved after the last approval: approving a course says "Your plans are updated" (QA-DEF-13557). The coach saw that lesson before the class, so it is also the one that was taught (13616). A class that began before the approval keeps what it has. */
function savedFor(rows: FactRows, months: readonly Approved[], id: string, at: number): Pick<Stop, 'saved' | 'old'> {
  const saved = rows.taught?.[id]; if (!saved) return {}; return saved.at && months.some(m => Date.parse(m.at) > Date.parse(saved.at!) && Date.parse(m.at) < at) ? { old: true } : { saved };
}
const approvals = (rows: FactRows, batch: string): Approved[] => rows.months?.[batch] ?? (rows.started?.[batch] ? [{ at: rows.started[batch], weeks: (rows.weeks?.[batch] ?? []).map(name => ({ name, lessons: [] })) }] : []);
export function wayOf(rows: FactRows, batch: string): Way {
  const known = ways.get(rows) ?? ways.set(rows, new Map()).get(rows)!, before = known.get(batch); if (before) return before;
  const tz = rows.timezone, months = approvals(rows, batch), own = rows.sessions.filter(s => s.batch_id === batch).map(s => ({ s, at: Date.parse(s.starts_at), day: dayOf(s.starts_at, tz), time: localParts(s.starts_at, tz).time })).sort((a, b) => a.at - b.at || a.s.id.localeCompare(b.s.id));
  // A weekly class keeps its id when it is moved, so it keeps its place too. One added by hand comes after the weekly ones of its week. Where no class is a weekly one, all count by their time.
  const inPlace = new Set(rows.academy ? own.filter(x => stableId(rows.academy!, 'class', batch, dateOf(x.day), x.time) === x.s.id).map(x => x.s.id) : []), times = [...new Set(own.filter(x => inPlace.has(x.s.id)).map(x => x.time))].sort();
  const all = own.map(x => { const was = !inPlace.size || inPlace.has(x.s.id) ? x.day : planned(rows.academy!, batch, x.s, times, tz); return { ...x, day: was ?? x.day, extra: was === null }; });
  const regular = all.filter(x => !x.extra), seen = regular.length ? Math.min(...regular.map(x => x.day)) : null, told = rows.first?.[batch] ? dayOf(rows.first[batch], tz) : null, whole = !rows.since || (seen !== null && seen >= dayOf(rows.since, tz) + 7);
  const first = seen !== null && (told === null ? whole : told >= Math.min(...own.map(x => dayOf(x.at, tz)))) ? seen : told;
  // The course counts from the day it was confirmed; from the first class where that was in the seven days before, so that approving in the first week changes nothing.
  const since = months.length ? Date.parse(months[0].at) : null, confirmed = since === null ? null : dayOf(since, tz), again = confirmed !== null && !(first !== null && first <= confirmed && confirmed - first < 7);
  // A class that meets seven days or later after that begins with week 1 all the same (QA-DEF-13558).
  const coming = since === null ? [] : regular.filter(x => x.at >= since).map(x => Math.max(x.day, confirmed!)), next = rows.since && confirmed !== null && dayOf(rows.since, tz) > confirmed ? (rows.from?.[batch] ? dayOf(rows.from[batch], tz) : null) : coming.length ? Math.min(...coming) : null;
  const origin = confirmed === null ? null : !again ? first : next !== null && next - confirmed >= 7 ? next : confirmed;
  const now = rows.now ? Date.parse(rows.now) : null;
  const place = (isPre: (x: (typeof all)[number]) => boolean) => {
    const placed = all.map(x => { const pre = isPre(x), from = !pre ? origin! : first ?? EPOCH, week = Math.max(0, Math.floor((x.day - from) / 7)); return { ...x, pre, week: pre && first === null ? week % 12 : week, line: pre ? week : week + 1e6 }; });
    const inWeek = (x: (typeof placed)[number]) => placed.filter(y => y.line === x.line).sort((a, b) => Number(a.extra) - Number(b.extra) || a.day - b.day || a.at - b.at || a.s.id.localeCompare(b.s.id));
    const sizes = new Map<number, number>(); for (const x of placed) if (!x.extra) sizes.set(x.line, (sizes.get(x.line) ?? 0) + 1);
    const often = new Map<number, number>(); for (const n of sizes.values()) often.set(n, (often.get(n) ?? 0) + 1);
    return { at: placed.map(x => ({ ...x, slot: inWeek(x).indexOf(x) })), perWeek: Math.min(MOST, [...often].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 1) };
  };
  const { at: placed, perWeek } = place(x => origin === null || (again && x.at < since!)), plain = again && origin !== null && placed.some(x => x.pre) ? place(() => true) : null;
  const stops = placed.map((x, i): Stop => ({ id: x.s.id, at: x.at, end: now !== null && (x.s.ends_at ? Date.parse(x.s.ends_at) : x.at + 3_600_000) <= now, week: x.week, slot: x.slot, pre: x.pre, off: x.s.status === 'cancelled', ...(!x.pre && x.at < since! ? { early: true as const } : {}), ...savedFor(rows, months, x.s.id, x.at), ...(plain && { plain: { week: plain.at[i].week, slot: plain.at[i].slot, perWeek: plain.perWeek } }) }));
  const blocks = new Map<number, Given>(); if (origin !== null) for (const m of months) if (m.weeks.length) { const block = Math.max(0, Math.floor((dayOf(m.at, tz) - origin) / 28)); blocks.set(block, { block, weeks: m.weeks }); }
  const way = { stops, given: [...blocks.values()], origin, perWeek }; known.set(batch, way); return way;
}
/** Whether a class at this time belongs to the course that was confirmed: not before its first day, and never while no course was. */
export const inCourse = (rows: FactRows, batch: string, at: string): boolean => { const { origin } = wayOf(rows, batch); return origin !== null && dayOf(at, rows.timezone) >= origin; };
/** Week 1 to 4 of the month a class is in, and whether the coach approved that month; `block` counts the months from 0. null: no course was ever confirmed for it. */
export function courseOf(rows: FactRows, batch: string, now: Date): { week: number; block: number; confirmed: boolean } | null {
  const { origin } = wayOf(rows, batch); if (origin === null) return null;
  const days = Math.max(0, dayOf(now.getTime(), rows.timezone) - origin), block = Math.floor(days / 28); return { week: Math.floor((days % 28) / 7) + 1, block, confirmed: approvals(rows, batch).some(m => Math.max(0, Math.floor((dayOf(m.at, rows.timezone) - origin) / 28)) === block) };
}

// The months, and the lesson at each place ------------------------------------------------------------------------------------
/** The lessons a week's name stands for: of the weeks the course names so, else the lesson with that title. */
const lessonsNamed = (pack: ExpertisePack, name: string): string[] => { const weeks = pack.roadmaps.flatMap(r => r.weeks.filter(w => w.theme === name).map(w => w.templateIds)); return weeks.length ? [...new Set(weeks.flat())] : pack.sessionTemplates.filter(t => t.title === name).map(t => t.id); };
/** Whether weeks given to parents earlier still fit a class: not when no lesson a week is named after may be shown to it any more. Names the course does not know say nothing. */
export function weeksFit(pack: ExpertisePack, f: ClassFacts, given: readonly string[]): boolean {
  if (f.unread) return true; // a read that failed is no reason to alarm the owner
  const now = courseFor(pack, f), ids = new Set(now.sessionTemplates.map(t => t.id)), themes = new Set(now.roadmaps.flatMap(r => r.weeks.map(w => w.theme)));
  return given.every(name => { if (themes.has(name)) return true; const about = [...pack.roadmaps.flatMap(r => r.weeks.filter(w => w.theme === name).map(w => w.templateIds[0])), ...pack.sessionTemplates.filter(t => t.title === name).map(t => t.id)]; return !about.length || about.some(id => ids.has(id)); });
}
type Block = { id: string; title: string; names: string[]; /** By week: its lessons, in the order they are taught. */ weeks: string[][]; /** By class of the week, then by week. */ rows: string[][] };
type Grid = { ids: string[]; mine: Set<string>; /** Lessons above beginner: a new class gets them after its first month (QA-DEF-14023). */ hard: Set<string>; /** Lessons that stand only at the end of a month: they look back on it (QA-DEF-13560). */ closing: Set<string>; blocks: Block[] };
const grids = new WeakMap<ExpertisePack, Map<string, Grid>>();
function gridOf(pack: ExpertisePack, f: ClassFacts, given: readonly Given[]): Grid {
  const key = JSON.stringify([what(f), f.perWeek ?? 1, given]), known = grids.get(pack) ?? grids.set(pack, new Map()).get(pack)!, before = known.get(key); if (before) return before;
  const lessons = courseFor(pack, { ...f, ageBand: bandFor(pack, f.ageBand) }).sessionTemplates, may = new Set(lessons.map(t => t.id)), ids = [...new Set([...monthsFor(pack, what(f)).flatMap(m => m.weeks.flatMap(w => w.templateIds)).filter(id => may.has(id)), ...may])];
  const special = f.specialisation?.toLowerCase(), bases = new Set(Object.entries(BUILDS_ON[pack.code] ?? {}).filter(([id]) => may.has(id)).flatMap(([, needs]) => needs.flat())) /* others wait for these, so they do not look back on the month (P297) */, early = new Set(pack.roadmaps.flatMap(r => r.weeks.slice(0, 3).flatMap(w => w.templateIds))), grid: Grid = { ids, blocks: [], closing: new Set(pack.roadmaps.flatMap(r => r.weeks[3]?.templateIds ?? []).filter(id => !early.has(id) && !bases.has(id))), hard: new Set(lessons.filter(t => !t.levels.includes('beginner')).map(t => t.id)), mine: new Set(special ? lessons.filter(t => t.tags?.specialisations?.some(s => s.toLowerCase() === special)).map(t => t.id) : []) };
  known.set(key, grid); return grid;
}
const orders = <T,>(list: readonly T[]): T[][] => (list.length < 2 ? [[...list]] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [x, ...rest])));
/** The order of the lessons inside each week: no week opens with the lesson the one before it ended on, and the lesson that is new this month comes first. The given order wins where nothing speaks against it. */
function inOrder(weeks: readonly string[][], perWeek: number, last: string | undefined, mine: ReadonlySet<string>): string[][] {
  let ways: { cost: number; end?: string; made: string[][] }[] = [{ cost: 0, end: last, made: [] }]; const used = new Set<string>();
  for (const week of weeks) {
    const head = week.slice(0, 4), tail = week.slice(4), next = orders(head).flatMap((list, n) => { const order = [...list, ...tail], own = n * 0.01 + list.reduce((c, id, i) => c + (used.has(id) ? 1 : mine.has(id) ? 0 : 0.3) * (list.length - i), 0); return ways.map(w => ({ cost: w.cost + own + (order[0] === w.end ? 100 : 0), end: order[perWeek - 1], made: [...w.made, order] })); });
    const best = new Map<string | undefined, (typeof ways)[number]>(); for (const w of next) if (!(best.get(w.end)?.cost! <= w.cost)) best.set(w.end, w); // eslint-disable-line @typescript-eslint/no-non-null-asserted-optional-chain
    ways = [...best.values()]; week.forEach(id => used.add(id));
  }
  return ways.reduce((a, b) => (b.cost < a.cost ? b : a)).made;
}
const nameKey = (names: readonly string[]) => JSON.stringify(names);
/** Month `n` of this class: the one parents were given while it fits, else the next one of the course, else one made of the lessons it had longest ago. */
function blockOf(pack: ExpertisePack, f: ClassFacts, given: readonly Given[], n: number): Block {
  const grid = gridOf(pack, f, given), { ids, blocks } = grid, perWeek = f.perWeek ?? 1;
  while (blocks.length <= n) {
    const at = blocks.length, prev = blocks[at - 1], last = prev && ids.length ? fill(grid, at - 1, perWeek - 1)[3] : undefined, may = new Set(ids), told = given.find(g => g.block === at), titled = new Map(pack.sessionTemplates.map(t => [t.title, t.id]));
    let made: Omit<Block, 'rows'> | null = null;
    if (told && told.weeks.length >= 4 && weeksFit(pack, { ...f, unread: undefined }, told.weeks.map(w => w.name))) {
      const weeks = told.weeks.slice(0, 4).map(w => { const named = [...new Set(w.lessons.map(t => titled.get(t)).filter((id): id is string => !!id && may.has(id)))]; return named.length ? named : lessonsNamed(pack, w.name).filter(id => may.has(id)); });
      if (weeks.every(w => w.length)) made = { id: `given-${at}`, title: '', names: told.weeks.slice(0, 4).map(w => w.name), weeks };
    }
    const had = new Map<string, number>(); blocks.forEach((b, i) => b.weeks.forEach((w, k) => w.forEach(id => had.set(id, i * 4 + k))));
    if (!made) {
      const past = new Set(blocks.map(b => nameKey(b.names))), months = monthsFor(pack, what(f)).filter(m => m.weeks.length >= 4), fresh = (m: Month) => new Set(m.weeks.flatMap(w => w.templateIds).filter(id => !had.has(id))).size;
      const month = at ? months.find(m => !past.has(nameKey(m.weeks.map(w => w.theme))) && fresh(m) >= 2) : months[0];
      if (month) made = { id: month.id, title: month.title, names: month.weeks.map(w => w.theme), weeks: inOrder(month.weeks.map(w => { const list = w.templateIds.filter(id => may.has(id)), easy = at ? list : list.filter(id => !grid.hard.has(id)); return easy.length ? easy : list; }), perWeek, last, grid.mine) };
    }
    if (!made && ids.length > 1) {
      const since = new Map(had), title = (id: string) => pack.sessionTemplates.find(t => t.id === id)!.title, pickedNow: string[] = [];
      for (let k = 0; k < 4; k++) { const id = ids.filter(x => x !== (pickedNow[k - 1] ?? last)).reduce((best, x) => ((since.get(x) ?? -1) < (since.get(best) ?? -1) ? x : best)); pickedNow.push(id); since.set(id, at * 4 + k); }
      if (prev && nameKey(pickedNow.map(title)) === nameKey(prev.names) && pickedNow[1] !== last && pickedNow[0] !== pickedNow[2]) [pickedNow[0], pickedNow[1]] = [pickedNow[1], pickedNow[0]];
      made = { id: `month-${at + 1}`, title: pack.roadmaps[0]?.title ?? pack.copy.roadmapTitle, names: pickedNow.map(title), weeks: pickedNow.map(id => [id]) };
    }
    const block: Block = { ...(made ?? { id: '', title: '', names: [], weeks: [[], [], [], []] }), rows: [] }; blocks.push(block);
    // A month that has one lesson two weeks running gets another one between, so that parents are told what is taught.
    if (made && !told && ids.length > 1) for (let w = 0; w < 4; w++) { const end = w ? endOf(block.weeks[w - 1], perWeek) : last, list = block.weeks[w]; if (list[0] === end) list.unshift(best(grid, at, w, [[...block.weeks.map(x => x[0])]], [], [], new Set([end!, ...list, ...(block.weeks[w + 1] ?? []).slice(0, 1)]))); }
    if (ids.length) for (let j = 0; j < perWeek; j++) fill(grid, at, j);
    // A week has as many lessons as it usually has classes: that is what parents are given, and what is taught.
    if (made) block.weeks = block.weeks.map((w, k) => { const list = [...w]; for (let j = 0; j < perWeek; j++) if (!list.includes(block.rows[j][k])) list.push(block.rows[j][k]); return list.slice(0, 6); });
    // The lesson that looks back on the month comes behind the others of its week, also with four or more classes a week (QA-DEF-14017, P297).
    let moved = false; if (made && !told && perWeek > 2) for (let w = 0; w < 3; w++) { const list = block.weeks[w], back = list.filter(id => grid.closing.has(id)); if (!back.length || back.includes(list[0]) || back.every((id, i) => list[list.length - back.length + i] === id)) continue; block.weeks[w] = [...list.filter(id => !back.includes(id)), ...back]; moved = true; }
    // Few lessons fit, and an early week would end on the one that looks back on the month: next week's first lesson comes in the middle of this week instead (QA-DEF-14017).
    if (made && !told && perWeek > 2) { for (let w = 0; w < 3; w++) { const list = block.weeks[w], next = block.weeks[w + 1][0], end = list.length - 1; if (end < 2 || !grid.closing.has(list[end]) || !next || grid.closing.has(next) || list.includes(next)) continue; block.weeks[w] = [...list.slice(0, end - 1), next, list[end - 1]]; moved = true; }
      if (moved) { block.rows = []; for (let j = 0; j < perWeek; j++) fill(grid, at, j); } }
    if (made && !told && ids.length && (FIRST_LESSONS[pack.code] || tooEarly(pack, blocks, perWeek))) { block.weeks = inTurn(pack, { ...f, given: [...given] }, at); block.rows = [];
      // A week is never named after a lesson it does not bring (P297).
      if (BUILDS_ON[pack.code]) block.names = block.names.map((name, w) => { const its = lessonsNamed(pack, name)[0], now = block.weeks[w]; return !its || !now.length || now.includes(its) ? name : pack.sessionTemplates.find(t => t.id === now[0])!.title; });
      for (let j = 0; j < perWeek; j++) fill(grid, at, j); }
  }
  return blocks[n];
}
/** Whether the newest month brings a lesson before one it builds on, as it is taught or as parents read it (QA-DEF-14018). */
function tooEarly(pack: ExpertisePack, blocks: readonly Block[], perWeek: number): boolean {
  if (!BUILDS_ON[pack.code]) return false; const had: string[] = [], read: string[] = []; let wrong = false;
  blocks.forEach((b, n) => b.weeks.forEach((list, w) => { const now = n === blocks.length - 1;
    for (let j = 0; j < perWeek; j++) { const id = b.rows[j]?.[w]; if (!id) continue; if (now && needsOf(pack, id, had).length) wrong = true; had.push(id); }
    if (now && list.some(id => needsOf(pack, id, [...read, ...list]).length)) wrong = true; read.push(...list); }));
  return wrong;
}
/** The lesson a week ends on, where the month itself says so. */
const endOf = (list: readonly string[], perWeek: number) => list[perWeek - 1];
/** Another lesson for week `w`, beyond what the month says: what is new to the class (in the first two weeks another lesson of the month, so nobody is taken ahead of the pieces), else what it had longest ago. */
function best(grid: Grid, at: number, w: number, rows: readonly (readonly string[])[], before: readonly (readonly string[])[], inWeek: readonly string[], not: ReadonlySet<string>): string {
  const far = (id: string) => { let d = Infinity; for (const r of rows) r.forEach((x, k) => { if (x === id) d = Math.min(d, Math.abs(k - w)); }); for (const r of before) r.forEach((x, k) => { if (x === id) d = Math.min(d, w + 4 - k); }); return d; };
  const score = (id: string) => { const d = far(id); return (at === 0 && grid.hard.has(id) ? -5000 : 0) + (inWeek.includes(id) ? -1000 : 0) + (not.has(id) ? -400 : 0) + (w < 3 && grid.closing.has(id) ? -300 : 0) + (d <= 1 ? -200 : 0) + (d === Infinity ? (at === 0 && w < 2 ? 40 : 100) : 50 + 3 * Math.min(d, 4)) + (grid.mine.has(id) ? 20 : 0); };
  return grid.ids.reduce((a, b) => (score(b) > score(a) ? b : a));
}
/** The lesson of the `j`th class of each week: the month's own, then `best`. Never twice in a week while there is another. */
function fill(grid: Grid, at: number, j: number): string[] {
  const block = grid.blocks[at]; if (block.rows[j]) return block.rows[j]; if (j) fill(grid, at, j - 1); if (at) fill(grid, at - 1, j);
  const row: string[] = [], before = at ? grid.blocks[at - 1].rows.slice(0, j + 1) : [];
  for (let w = 0; w < 4; w++) {
    const own = block.weeks[w][j], inWeek = block.rows.slice(0, j).map(r => r[w]); if (own && !inWeek.includes(own)) { row.push(own); continue; }
    row.push(best(grid, at, w, [...block.rows.slice(0, j), row], before, inWeek, new Set(block.weeks[w + 1]?.slice(0, 1))));
  }
  block.rows[j] = row; return row;
}
const NEVER: readonly Given[] = [];
const lessonAt = (pack: ExpertisePack, f: ClassFacts, s: Pick<Stop, 'week' | 'slot' | 'pre'>): string | null => {
  const given = s.pre ? NEVER : f.given ?? NEVER, n = Math.floor(s.week / 4), grid = gridOf(pack, f, given); if (!grid.ids.length) return null; blockOf(pack, f, given, n); return fill(grid, n, s.slot)[s.week % 4];
};
const heldBefore = (way: readonly Stop[], got: readonly (string | null)[], i: number): string[] => way.slice(0, i).flatMap((x, k) => (!x.off && (!x.pre || x.saved) && got[k] ? [got[k]!] : []));
/** Where nothing has to be learned on kit first, every class that was held counts, whether the course was approved or not. */
const allHeld = (way: readonly Stop[], got: readonly (string | null)[], i: number): string[] => way.slice(0, i).flatMap((x, k) => (!x.off && got[k] ? [got[k]!] : []));
const hadBefore = (pack: ExpertisePack, f: ClassFacts): string[] => { const upTo = f.at ?? f.over ?? 0; return f.way && upTo ? (FIRST_LESSONS[pack.code] ? heldBefore : allHeld)(f.way, walk(pack, f, f.way), upTo) : []; };
const walked = new WeakMap<readonly Stop[], WeakMap<ExpertisePack, Map<string, (string | null)[]>>>();
/** The lesson of every date of the class, in the order they are taught. */
function walk(pack: ExpertisePack, f: ClassFacts, way: readonly Stop[]): (string | null)[] {
  const of = walked.get(way) ?? walked.set(way, new WeakMap()).get(way)!, known = of.get(pack) ?? of.set(pack, new Map()).get(pack)!, key = JSON.stringify([what(f), f.given]), before = known.get(key); if (before) return before;
  const { ids, closing, hard } = gridOf(pack, f, NEVER), may = new Set(ids), exists = new Set(pack.sessionTemplates.map(t => t.id)), base = way.map(s => lessonAt(pack, f, s)), got: (string | null)[] = [], begins = way.find(s => !s.pre)?.at ?? Infinity;
  // The lessons that come first count only when they were held after the course was approved, or saved for a class before. So a cancelled "Stopping" is made up for, and a course nobody approved stays off the wheels.
  const first = FIRST_LESSONS[pack.code]?.lessons, unapproved = way.map(x => ({ ...x, pre: true })), lesson = new Map(pack.sessionTemplates.map(t => [t.id, t])), rules = ordered(pack), waits = (id: string, had: readonly string[]) => rules && !!lesson.get(id) && waitsFor(pack, lesson.get(id)!, had);
  /** The lesson to give in place of one that comes too early: what it builds on, and what that builds on. */
  const under = (id: string, had: readonly string[], pool: readonly string[]): string | undefined => { for (const need of needsOf(pack, id, had)) for (const x of need) { if (!may.has(x)) continue; const now = pool.includes(x) ? x : under(x, had, pool); if (now) return now; } return undefined; };
  const same = (a: Stop, b: Stop) => a.week === b.week && a.pre === b.pre; let prev: string | null = null;
  // A class from before a later approval keeps the lesson it was shown: worked out with the classes after it as they stood then, for a repeat gives way to what comes next (P297).
  const plain = way.find(s => s.plain)?.plain, shownThen = plain ? walk(pack, { ...f, perWeek: plain.perWeek }, way.map(({ plain: p, early: _, ...s }) => ({ ...s, pre: true, week: p!.week, slot: p!.slot }))) : null;
  way.forEach((s, i) => {
    if (shownThen && s.pre) { got.push(shownThen[i]); if (!s.off) prev = shownThen[i]; return; }
    // What was taught stands. What is saved for a class to come stands while the class may be shown it.
    // A class held before the approval was shown the lesson of a course nobody approved yet, so that is what it had: never one of the approved month (P297).
    const shown = s.pre || !!s.early, had = first ? heldBefore(shown ? unapproved : way, got, i) : rules ? allHeld(way, got, i) : [];
    const saved = s.saved && s.saved.pack === pack.code && exists.has(s.saved.lesson) && (s.end || (may.has(s.saved.lesson) && !waits(s.saved.lesson, had))) ? s.saved.lesson : null;
    let id = saved ?? base[i];
    const ready = rules ? ids.filter(x => !waits(x, had)) : ids, easy = s.week < 4 ? ready.filter(x => !hard.has(x) || x === base[i] /* a month parents were given stays */) : ready, pool = easy.length ? easy : ready; // a new class stays at beginner level for its first month (QA-DEF-14023)
    if (!saved && id && rules && !pool.includes(id)) id = first?.find(x => pool.includes(x) && !had.includes(x)) ?? under(id, had, pool) ?? pool.find(x => x !== prev && !had.includes(x)) ?? pool.find(x => x !== prev) ?? pool[0] ?? null;
    // One that was called off comes in the next class that is held, also where that class could go on without it, in shoes (QA-DEF-14022).
    const missed = first && !saved && !shown && !s.off && !(id && first.includes(id) && !had.includes(id)) ? first.find(x => pool.includes(x) && !had.includes(x) && way.some((w, k) => k < i && w.off && got[k] === x)) : undefined; if (missed) id = missed;
    if (!saved && id && !s.off && pool.length > 1) {
      const week = way.flatMap((x, k) => (k < i && !x.off && same(x, s) ? [got[k]] : [])), recent = !s.pre && s.week === 0 ? way.flatMap((x, k) => (k < i && x.pre && !x.off && begins - x.at < 7 * DAY ? [got[k]] : [])) : [];
      if (!(!shown && first?.includes(id) && !had.includes(id)) && (id === prev || recent.includes(id) || week.includes(id))) { // a first lesson the class still waits for is no repeat (P266)
        const later = way.flatMap((x, k) => (k > i && same(x, s) ? [base[k]] : [])), next = base[way.findIndex((x, k) => k > i && !x.off)], since = (x: string) => { const k = got.lastIndexOf(x); return k < 0 ? 12 : Math.min(12, i - k); }, own = blockOf(pack, f, s.pre ? NEVER : f.given ?? NEVER, Math.floor(s.week / 4)).weeks[s.week % 4];
        const score = (x: string) => (x === prev ? -5000 : 0) + (s.week < 4 && hard.has(x) ? -4000 : 0) + (recent.includes(x) ? -500 : 0) + (week.includes(x) ? -1000 : 0) + (x === next ? -300 : 0) + (s.week % 4 < 3 && closing.has(x) ? -200 : 0) + (later.includes(x) ? -100 : 0) + (own.includes(x) ? 50 : 0) + since(x);
        // A course approved later opens with week 1 as parents read it: another lesson of that week if there is one, else the same again; the second week stays with its own lessons too while one of them is another than the last (13617).
        const opens = !s.pre && !s.early && s.week < 2 && begins > way[0].at, its = opens ? pool.filter(x => own.includes(x)) : [], from = opens && s.week === 0 ? [id, ...its] : its.some(x => x !== prev) ? its : pool; id = from.reduce((best, x) => (score(x) > score(best) ? x : best));
      }
    }
    got.push(id); if (!s.off) prev = id;
  });
  known.set(key, got); return got;
}
/** The lesson of this class. null: the course has nothing that may be shown to it. */
export const lessonOf = (pack: ExpertisePack, f: ClassFacts): string | null => (f.way && f.at !== undefined && f.way[f.at] ? walk(pack, f, f.way)[f.at] : firstOf(pack, lessonAt(pack, f, { week: f.week, slot: f.slot, pre: false }), f));
/** Without its dates nothing is known of what the class had. */
const firstOf = (pack: ExpertisePack, id: string | null, f: ClassFacts): string | null => { const t = pack.sessionTemplates.find(x => x.id === id); return !t || !waitsFor(pack, t, []) ? id : gridOf(pack, f, NEVER).ids.find(x => !waitsFor(pack, pack.sessionTemplates.find(y => y.id === x)!, [])) ?? null; };
/** What the week of this class is about, as its four weeks name it (V6.6-CHG-45). It is the week of the class's own date, not of today. null: the course names none. */
export const themeOf = (pack: ExpertisePack, f: ClassFacts): string | null => { const s = f.way?.[f.at ?? -1], week = s?.week ?? f.week; return blockOf(pack, f, s?.pre ? NEVER : f.given ?? NEVER, Math.floor(week / 4)).names[week % 4] ?? null; };
/** The month to approve for this class now, with the lessons its classes will get. null: none fits, or it would be the same weeks once more. */
export function monthOffered(pack: ExpertisePack, f: ClassFacts): Month | null {
  const n = f.block ?? 0, given = f.given ?? NEVER, b = blockOf(pack, f, given, n); if (!b.names.length || new Set(b.weeks.flat()).size < 2 || (n > 0 && nameKey(b.names) === nameKey(blockOf(pack, f, given, n - 1).names))) return null;
  return { id: b.id, title: b.title, weeks: b.names.map((theme, i) => ({ theme, templateIds: [...b.weeks[i]] })) };
}
/** Where some lessons come first, a month as written is not yet what is taught: these are the lessons the walk gives its four weeks when every class is held (P297). */
function inTurn(pack: ExpertisePack, f: ClassFacts, n: number): string[][] {
  const per = f.perWeek ?? 1, way = Array.from({ length: (n + 1) * 4 * per }, (_, i): Stop => ({ id: `turn-${i}`, at: (Math.floor(i / per) * 7 + (i % per)) * DAY, end: false, week: Math.floor(i / per), slot: i % per, pre: false, off: false })), got = walk(pack, f, way);
  return [0, 1, 2, 3].map(k => [...new Set(got.slice((n * 4 + k) * per, (n * 4 + k + 1) * per).filter((id): id is string => !!id))]);
}
