// What the memory of class, activity, child and coach may say (10-V6.6-CHANGES 4.5): the only place that makes these sentences. Pure: no clock, no database, no React.
// "Class" is a class date with a saved review or a kept moment. No percentage, score, rank, comparison of children or "mastered" (V6-R-83); a pattern needs three classes (V6-R-82).
import { CLASS_REVIEW_LIMITS, type ClassMemoryRow, type ClassReviewOut, type NoteSection, type NoteSource, type SafetyKind, type SkillOut, type SkillValue } from '../../contracts/classReview';
import { shipped, type Words } from '../../library';
import { askedAbout, classmates, firstName, mentionsIn, type KnownChild } from './names';

export type { KnownChild } from './names';
/** One kept line. section "you" is a line of My teaching, there only for the coach who wrote it. */
export type MemoryNote = {
  id: string; section: NoteSection | 'you'; student: string | null; studentName: string | null; activity: { key: string; name: string } | null; worked: boolean | null; body: string; source: NoteSource; quote: string | null; at: number | null;
  edited: boolean; safety: SafetyKind | null; capture: string | null; created: string; skills: SkillOut[]; theme: string | null; mine: boolean;
};
/** One class date. `reviews`: the review of each coach who has one, the caller's own first. */
export type ClassDay = { session: string; batch: string; className: string; startsAt: string; endsAt: string; reviewed: boolean; reviews: ClassReviewOut[]; notes: MemoryNote[]; /** The caller teaches it: only these count in My teaching. */ mine: boolean };
/** A row with what this phone holds put into it. `waits`: that many of its notes are not sent yet, so nothing may call them saved (QA-DEF-15059). */
export type MemoryRow = ClassMemoryRow & { waits?: number };
export type ChildNote = MemoryNote & { session: string; batch: string; className: string; startsAt: string; reviewed: boolean };

const small = (s: string) => s.trim().toLocaleLowerCase(), lowerFirst = (s: string) => (/^\p{Lu}(?!\p{Lu})/u.test(s) && !/^I\b/.test(s) ? s.charAt(0).toLocaleLowerCase() + s.slice(1) : s);
const newestFirst = <T,>(list: readonly T[]) => [...list].reverse();
const ENGAGEMENT = 'engagement', PRAISE = 'what went well';

/** The rows of `class_memory`, in any order, as class dates, oldest first. A date with ticks only is no class; one that two coaches reviewed is one class. */
export function classDays(rows: readonly ClassMemoryRow[]): ClassDay[] {
  const days = new Map<string, ClassDay>();
  for (const r of [...rows].sort((a, b) => Number(b.mine) - Number(a.mine))) {
    if (!r.review && !r.notes.length && !r.reflections.length) continue;
    const notes: MemoryNote[] = [
      ...r.notes.map((n): MemoryNote => ({ id: n.id, section: n.section, student: n.student, studentName: n.student_name, activity: n.activity_key ? { key: n.activity_key, name: n.activity_name ?? '' } : null, worked: n.worked, body: n.body, source: n.source, quote: n.quote, at: n.at_seconds, edited: n.edited, safety: n.safety, capture: n.capture, created: n.created_at, skills: n.skills, theme: null, mine: r.mine })),
      ...(r.mine ? r.reflections : []).map((n): MemoryNote => ({ id: n.id, section: 'you', student: null, studentName: null, activity: null, worked: null, body: n.body, source: n.source, quote: n.quote, at: n.at_seconds, edited: false, safety: null, capture: n.capture, created: n.created_at, skills: [], theme: n.theme, mine: true })),
    ];
    const had = days.get(r.session_id);
    if (had) { had.notes.push(...notes); if (r.review) { had.reviews.push(r.review); had.reviewed = true; } had.mine ||= r.mine; }
    else days.set(r.session_id, { session: r.session_id, batch: r.batch_id, className: r.class_name, startsAt: r.starts_at, endsAt: r.ends_at, reviewed: !!r.review, reviews: r.review ? [r.review] : [], notes, mine: r.mine });
  }
  return [...days.values()].map(d => ({ ...d, notes: d.notes.sort((a, b) => a.created.localeCompare(b.created)) })).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.session.localeCompare(b.session));
}
export const lastFive = (days: readonly ClassDay[]): ClassDay[] => days.slice(-5);
/** Everything kept about one child, oldest class first. */
export const childNotes = (days: readonly ClassDay[], student: string): ChildNote[] => days.flatMap(d => d.notes.filter(n => n.section === 'student' && n.student === student).map(n => ({ ...n, session: d.session, batch: d.batch, className: d.className, startsAt: d.startsAt, reviewed: d.reviewed })));
export const childClasses = (notes: readonly ChildNote[]): number => new Set(notes.map(n => n.session)).size;

/** The children the academy lists for this coach, and everybody a line was kept about: an invited coach's list has no child who left their classes. */
export function everyone(children: readonly KnownChild[], days: readonly ClassDay[]): KnownChild[] { const known = new Set(children.map(c => c.id)); return [...children, ...childrenIn(days).filter(c => c.name && !known.has(c.id)).map(c => ({ ...c, left: true }))]; }

/* ---------- a skill of a child ---------- */
export type SkillKind = 'early' | 'work' | 'up' | 'mixed';
export type SkillMemory = { skill: string; kind: SkillKind; sentence: string; /** One for each class that noted it, oldest first. */ seen: { session: string; startsAt: string; value: SkillValue }[] };
const times = (t: Words, n: number, one: Parameters<Words>[0], many: Parameters<Words>[0]) => t(n === 1 ? one : many, { count: String(n) });
function patternOf(values: readonly SkillValue[], t: Words): { kind: SkillKind; sentence: string } {
  const all = values.length, hard = values.filter(v => v === 'work').length;
  if (all < 3) return { kind: 'early', sentence: times(t, all, 'memory.too-early-one', 'memory.too-early') };
  if (values.slice(-3).every(v => v === 'work')) return { kind: 'work', sentence: t('memory.needed-practice', { count: String(hard) }) };
  if (hard && values.slice(-2).every(v => v === 'up')) return { kind: 'up', sentence: t('memory.hard-at-first', { count: '2' }) };
  if (!hard) return { kind: 'up', sentence: t('memory.going-well', { count: String(all) }) };
  return { kind: 'mixed', sentence: t('memory.up-and-down') };
}
/** The skills noted for a child, the most noted first. Two notes on one date are one class, and the newer counts. */
export function skillsOf(notes: readonly ChildNote[], t: Words): SkillMemory[] {
  const found = new Map<string, { skill: string; at: Map<string, { session: string; startsAt: string; value: SkillValue }> }>();
  for (const n of notes) for (const s of n.skills) {
    const key = small(s.skill), had = found.get(key) ?? { skill: s.skill, at: new Map() }; found.set(key, had);
    had.at.set(n.session, { session: n.session, startsAt: n.startsAt, value: s.value });
  }
  return [...found.values()].map(({ skill, at }) => { const seen = [...at.values()]; return { skill, seen, ...patternOf(seen.map(x => x.value), t) }; }).sort((a, b) => b.seen.length - a.seen.length);
}
/** ▲ up, ○ work, · null: one for each of the last five classes in `days`. */
export const dotsOf = (skill: SkillMemory, days: readonly ClassDay[]): (SkillValue | null)[] => lastFive(days).map(d => skill.seen.find(x => x.session === d.session)?.value ?? null);
/** Skills whose newest note is "needs practice": the tab Next steps. */
export const stillHard = (skills: readonly SkillMemory[]): SkillMemory[] => skills.filter(s => small(s.skill) !== ENGAGEMENT && s.seen.at(-1)?.value === 'work');

export type ThenAndNow = { skill: string; then: ChildNote & { value: SkillValue }; now: ChildNote & { value: SkillValue } };
/** The first and the newest note on one skill, from two different classes. `only`: skills to choose from. */
export function thenAndNow(notes: readonly ChildNote[], only?: readonly string[]): ThenAndNow | null {
  const found = new Map<string, { skill: string; list: (ChildNote & { value: SkillValue })[] }>(), wanted = only && new Set(only.map(small));
  for (const n of notes) if (!n.safety) for (const s of n.skills) { const key = small(s.skill); if (wanted && !wanted.has(key)) continue; const had = found.get(key) ?? { skill: s.skill, list: [] }; found.set(key, had); had.list.push({ ...n, value: s.value }); }
  const all = [...found].flatMap(([key, { skill, list }]) => { const then = list[0], now = list.at(-1)!; return then.session === now.session ? [] : [{ skill, then, now, weight: (then.value === 'work' && now.value === 'up' ? 1000 : 0) - (key === ENGAGEMENT ? 500 : 0) + Math.min(list.length, 400) }]; });
  const best = all.sort((a, b) => b.weight - a.weight)[0]; return best ? { skill: best.skill, then: best.then, now: best.now } : null;
}

/* ---------- class history ---------- */
/** `here`: the children who are in the class now; one who left keeps their notes and takes no place on these lists. */
type Here = ReadonlySet<string>;
const childrenIn = (days: readonly ClassDay[], here?: Here) => { const all = new Map<string, string>(); for (const d of days) for (const n of d.notes) if (n.section === 'student' && n.student) all.set(n.student, n.studentName ?? all.get(n.student) ?? ''); return [...all].filter(([id]) => !here || here.has(id)).map(([id, name]) => ({ id, name })); };
export type ChildSkill = { student: string; name: string; skill: string; sentence: string };
/** Only skills whose newest three notes are all "needs practice". */
export const needsAttention = (days: readonly ClassDay[], t: Words, here?: Here): ChildSkill[] => childrenIn(days, here).flatMap(c => skillsOf(childNotes(days, c.id), t).filter(s => s.kind === 'work').map(s => ({ student: c.id, name: c.name, skill: s.skill, sentence: s.sentence })));
export type ActivityMemory = { key: string; name: string; /** Class dates on which the coach said it worked, or did not. */ worked: number; not: number; classes: number; notes: (MemoryNote & { session: string })[] };
/** Each activity with a kept line, the one that worked most often first. Told twice on one date it counts once; the newer answer counts. */
export function actsOf(days: readonly ClassDay[]): ActivityMemory[] {
  const found = new Map<string, ActivityMemory>();
  for (const d of days) {
    const said = new Map<string, boolean>(), here = new Set<string>();
    for (const n of d.notes) if (n.activity) {
      const a = found.get(n.activity.key) ?? { key: n.activity.key, name: n.activity.name, worked: 0, not: 0, classes: 0, notes: [] }; found.set(a.key, a); a.name = n.activity.name || a.name; a.notes.push({ ...n, session: d.session }); here.add(a.key);
      if (n.section === 'class' && n.worked !== null) said.set(a.key, n.worked);
    }
    here.forEach(k => { found.get(k)!.classes++; }); said.forEach((ok, k) => { found.get(k)![ok ? 'worked' : 'not']++; });
  }
  return [...found.values()].sort((a, b) => b.worked - a.worked || b.classes - a.classes);
}
export const whatWorks = (days: readonly ClassDay[]): ActivityMemory[] => actsOf(days).filter(a => a.worked >= 2);
/** "In 3 classes. Worked well 2 times. Did not work 1 time." */
export const activityLine = (a: ActivityMemory, t: Words): string => [times(t, a.classes, 'memory.in-one-class', 'memory.in-classes'), ...(a.worked ? [times(t, a.worked, 'memory.worked-once', 'memory.worked-times')] : []), ...(a.not ? [times(t, a.not, 'memory.not-once', 'memory.not-times')] : [])].map(s => `${s}.`).join(' ');
/** Children whose newest note with a skill at this activity was "needs practice". */
export const neededPracticeAt = (a: ActivityMemory, here?: Here): string[] => { const newest = new Map<string, MemoryNote>(); a.notes.forEach(n => { if (n.student && n.skills.length && (!here || here.has(n.student))) newest.set(n.student, n); }); return [...newest.values()].filter(n => n.skills.some(s => s.value === 'work')).map(n => n.studentName ?? '').filter(Boolean); };
/** Classes of one week of a course with the aim reached or partly reached, in the coach's own answer (V6-R-88). `month`: 1 is the first month of the class. */
export const covered = (days: readonly ClassDay[], at: { course: string; month: number; week: number }): number => days.filter(d => d.reviews.some(r => r.course === at.course && (r.course_month ?? 1) === at.month && r.course_week === at.week && (r.aim === 'yes' || r.aim === 'part'))).length;
/** `mine` false: the answers of a staff coach, read by the owner. */
export const coveredLine = (count: number, t: Words, mine = true): string => (count ? times(t, count, mine ? 'memory.covered-one' : 'memory.coach-covered-one', mine ? 'memory.covered' : 'memory.coach-covered') : t('memory.not-covered'));

/* ---------- my teaching: only the caller's own lines ---------- */
export type ComingUp = { theme: string; sentence: string; days: ClassDay[] };
/** The same theme in three or more classes; praise is not listed. */
export function keepsComingUp(days: readonly ClassDay[], t: Words): ComingUp[] {
  const own = days.filter(d => d.mine), found = new Map<string, { theme: string; days: ClassDay[] }>();
  for (const d of own) for (const theme of new Set(d.notes.filter(n => n.section === 'you' && n.mine && n.theme).map(n => n.theme!))) { const key = small(theme), had = found.get(key) ?? { theme, days: [] }; found.set(key, had); had.days.push(d); }
  return [...found].filter(([key, x]) => key !== PRAISE && x.days.length >= 3).map(([, x]) => ({ ...x, sentence: t('memory.after-classes', { count: String(x.days.length), all: String(own.length) }) })).sort((a, b) => b.days.length - a.days.length);
}
const isMoment = (n: MemoryNote) => n.section === 'class' || n.section === 'student';
/** Whom each line speaks of: the child it was kept about, and everybody the words about the class or a child name (QA-DEF-15060); an idea for next time says nobody was there, as in V6. A first name two of them share says nobody; one that only one child of the list has is that child.
 * All lines are read in one go: getting ready for the names of an academy is the slow part, and a phone would wait for it at every line. */
function spokenOf(notes: readonly MemoryNote[], list: ReadonlySet<string>, known: readonly KnownChild[]): Set<string>[] {
  const said = notes.map(n => new Set(n.student ? [n.student] : [])), starts: number[] = []; let text = '';
  for (const n of notes) { starts.push(text.length); text += isMoment(n) ? `${n.body}.\n\n` : ''; }
  let i = 0;
  for (const { from, ids } of notes.length ? mentionsIn(text, known) : []) {
    while (i + 1 < starts.length && starts[i + 1] <= from) i++;
    if (notes[i].student && ids.includes(notes[i].student!)) continue; const here = ids.length > 1 ? ids.filter(id => list.has(id)) : ids; if (here.length === 1) said[i].add(here[0]);
  }
  return said;
}
/** In how many of the last five classes each child of the list is mentioned. A count, never a judgement. `known`: everybody the academy has, to tell two of one name apart. */
export function mentions(days: readonly ClassDay[], children: readonly KnownChild[], known: readonly KnownChild[] = children): { classes: number; children: { id: string; name: string; count: number }[] } {
  const last = lastFive(days.filter(d => d.mine)), lines = last.flatMap(d => d.notes.filter(n => n.mine).map(note => ({ day: d.session, note }))), said = spokenOf(lines.map(l => l.note), new Set(children.map(c => c.id)), known);
  return { classes: last.length, children: children.map(c => ({ id: c.id, name: c.name, count: new Set(lines.filter((_, i) => said[i].has(c.id)).map(l => l.day)).size })).sort((a, b) => b.count - a.count) };
}

/* ---------- before and during a class ---------- */
export type LookOut = ChildSkill & { note: MemoryNote; startsAt: string };
/** "Remember for this class": what was kept for next time, and up to three children whose newest note on a skill was "needs practice". `days`: of one class. */
export function rememberFor(days: readonly ClassDay[], t: Words, here?: Here): { ideas: MemoryNote[]; children: LookOut[] } {
  const ideas = newestFirst(days).map(d => d.notes.filter(n => n.section === 'next' && !n.safety)).find(l => l.length)?.slice(0, 4) ?? [];
  const children = childrenIn(days, here).flatMap((c): LookOut[] => {
    const notes = childNotes(days, c.id).filter(n => !n.safety), hard = stillHard(skillsOf(notes, t))[0], note = hard && newestFirst(notes).find(n => n.skills.some(s => small(s.skill) === small(hard.skill)));
    return note ? [{ student: c.id, name: c.name, skill: hard.skill, sentence: hard.sentence, note, startsAt: note.startsAt }] : [];
  });
  return { ideas, children: children.sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt)).slice(0, 3) };
}
/** "Last time: Rehan, unsure at first". `without`: the class that is running now. Null when nothing was kept there. */
export function lastTime(days: readonly ClassDay[], activity: string, t: Words, without?: string): string | null {
  const note = newestFirst(days).filter(d => d.session !== without).flatMap(d => newestFirst(d.notes)).find(n => n.activity?.key === activity && !n.safety && n.section !== 'you'); if (!note) return null;
  const name = note.activity!.name, body = note.student ? note.body : note.body.toLocaleLowerCase().startsWith(`${name.toLocaleLowerCase()} `) && name ? note.body.slice(name.length + 1) : note.body;
  return note.student && note.studentName ? t('memory.last-time-child', { name: firstName(note.studentName), line: lowerFirst(body) }) : t('memory.last-time', { line: lowerFirst(body) });
}

/* ---------- a line on the right page ---------- */
/** A line as a child's page shows it: every other child is "a classmate", also in the exact words (V6-R-84, V6-GAP-22). `children`: everybody the academy has today, also those who left. */
export function forChildPage<N extends Pick<MemoryNote, 'body' | 'quote'>>(note: N, children: readonly KnownChild[], own: string, t: Words): N {
  return { ...note, body: classmates(note.body, children, own, t) ?? t('memory.line-names-another'), quote: note.quote === null ? null : classmates(note.quote, children, own, t) };
}
/** Kept lines a message to this child's parent may start from: no safety word, no other child, and nothing that may be somebody's name. */
export const toParent = <N extends Pick<MemoryNote, 'body' | 'safety'>>(notes: readonly N[], children: readonly KnownChild[], own: string): N[] => notes.filter(n => !n.safety && inDoubt(n.body, children, own) === null);
const inDoubt = (body: string, children: readonly KnownChild[], own: string): string | null => askedAbout(body, children, own) ?? (classmates(body, children, own, shipped, true) === body ? null : '');
/** The lines `toParent` keeps back, so that none is lost without a word: the coach sees each one with the word it is asked about ('' when it is the whole line) and adds it with one tap. Never a safety line: that has its own way. */
export const heldForParent = <N extends Pick<MemoryNote, 'body' | 'safety'>>(notes: readonly N[], children: readonly KnownChild[], own: string): { note: N; word: string }[] => notes.flatMap(note => { const word = note.safety ? null : inDoubt(note.body, children, own); return word === null ? [] : [{ note, word }]; });
const SOURCE = { said: 'memory.you-said', wrote: 'memory.you-wrote', added: 'memory.you-added', tapped: 'memory.you-tapped', moment: 'memory.from-record', ai_saw: 'memory.ai-saw', ai_heard: 'memory.heard', ai_idea: 'memory.idea-you-added' } as const satisfies Record<NoteSource, Parameters<Words>[0]>;
/** The same for an owner who reads the line of a staff coach. */
const THEIRS = { ...SOURCE, said: 'memory.coach-said', wrote: 'memory.coach-wrote', added: 'memory.coach-added', tapped: 'memory.coach-tapped', ai_saw: 'memory.coach-ai-saw', ai_idea: 'memory.coach-idea' } as const satisfies Record<NoteSource, Parameters<Words>[0]>;
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** Where a line came from (V6-R-80): "You said · 0:42", "You wrote, then edited". */
export function sourceOf(note: Pick<MemoryNote, 'source' | 'edited'> & { mine?: boolean } & ({ at: number | null } | { at_seconds: number | null }), t: Words): string {
  const at = 'at' in note ? note.at : note.at_seconds; return `${t((note.mine === false ? THEIRS : SOURCE)[note.source])}${note.edited ? t('memory.then-edited') : ''}${at !== null && note.source === 'said' ? ` · ${clock(at)}` : ''}`;
}

/* ---------- "New across your classes", after Save ---------- */
export type News = { kind: 'child' | 'you' | 'activity'; about: string; line: string };
/** Patterns that were not there before this review, at most three: what needs help first, then the coach, then what works. */
export function newAcross(before: readonly ClassDay[], after: readonly ClassDay[], t: Words): News[] {
  const found: (News & { order: number })[] = [];
  for (const c of childrenIn(after)) {
    const was = new Map(skillsOf(childNotes(before, c.id), t).map(s => [small(s.skill), s.kind]));
    for (const s of skillsOf(childNotes(after, c.id), t)) if ((s.kind === 'work' || s.kind === 'up') && was.get(small(s.skill)) !== s.kind) found.push({ order: s.kind === 'work' ? 0 : small(s.skill) === ENGAGEMENT ? 4 : 3, kind: 'child', about: `${c.name}, ${small(s.skill)}`, line: lowerFirst(s.sentence) });
  }
  const themes = new Map(keepsComingUp(before, t).map(x => [small(x.theme), x.days.length]));
  for (const x of keepsComingUp(after, t)) if (x.days.length > (themes.get(small(x.theme)) ?? 0)) found.push({ order: 1, kind: 'you', about: t('memory.you'), line: t('memory.came-up', { theme: lowerFirst(x.theme), count: String(x.days.length) }) });
  const acts = new Map(actsOf(before).map(a => [a.key, a.worked]));
  for (const a of actsOf(after)) if (a.worked >= 3 && a.worked > (acts.get(a.key) ?? 0)) found.push({ order: 2, kind: 'activity', about: a.name, line: lowerFirst(t('memory.worked-times', { count: String(a.worked) })) });
  return found.sort((a, b) => a.order - b.order).slice(0, 3).map(({ order: _order, ...news }) => news);
}
/** Rows of one read (class_memory, student_memory). */
export const PAGE = CLASS_REVIEW_LIMITS.page;

/* ---------- which class waits for its review ---------- */
/** The caller's own row of a class date: reviewed, or with moments only. */
export const ownRow = <R extends ClassMemoryRow>(rows: readonly R[], session: string): R | null => rows.find(r => r.mine && r.session_id === session) ?? null;
const WEEK_MS = 7 * 86_400_000;
/** "The last class without a review" (V6-GAP-25): classes that are over, ended in the last 7 days, not cancelled, not reviewed by this coach; the newest two. The caller gives only the coach's own classes. */
export const waitingReviews = <C extends { id: string; endsAt: string; over: boolean; cancelled: boolean }>(classes: readonly C[], rows: readonly ClassMemoryRow[], now: Date): C[] =>
  classes.filter(c => c.over && !c.cancelled && now.getTime() - Date.parse(c.endsAt) <= WEEK_MS && !ownRow(rows, c.id)?.review).sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt)).slice(0, 2);
/** What was kept for the next class and means this child and nobody else, newest first, at most three. A name two children share claims nothing. */
export const nextFor = (days: readonly ClassDay[], child: KnownChild, children: readonly KnownChild[]): (MemoryNote & { startsAt: string })[] =>
  newestFirst(days).flatMap(d => d.notes.filter(n => n.section === 'next' && mentionsIn(n.body, children).some(m => m.ids.length === 1 && m.ids[0] === child.id)).map(n => ({ ...n, startsAt: d.startsAt }))).slice(0, 3);
