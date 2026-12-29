// The class review while the coach makes it, and the one save it becomes (10-V6.6-CHANGES 4.3). Pure: no clock, no network, no React. A draft lives on this phone only.
import type { Aim, ClassMemoryRow, NoteLineIn, Pace, ReviewMode, SkillValue } from '../../contracts/classReview';
import type { Words } from '../../library';
import type { ReviewData } from '../outbox/review';
import { newId } from '../students/newId';
import { ideasFor, kindOf, safetyOfText, themeOf, type Act, type Child, type DraftLine, type Idea } from './sort';

export type ReviewClass = { session: string; batch: string; name: string; startsAt: string; endsAt: string };
export type DraftSound = { id: string; seconds: number; fromFile: boolean; /** Its words are among the lines already. */ done?: boolean; /** What the browser wrote along, where the coach switched that on: used when the words service gives none. */ own?: string };
export type ReviewDraft = {
  /** The id of the review: made once, so the same save twice is one. */ id: string; /** The id it was begun with: a save of another phone may give it another one. */ root?: string; class: ReviewClass; step: 'choose' | 'hear' | 'write' | 'review'; mode: ReviewMode | null; words: string; sounds: DraftSound[]; lines: DraftLine[];
  /** What review-sort offered; null: the fixed rules offer. */ offered: Idea[] | null; ideas: Record<string, 'on' | 'hidden'>; /** Waiting lines the coach removed. */ gone: string[]; /** The words as they stand in "See or edit", until they are sorted or the box is closed. */ box?: string | null; aim: Aim | null; pace: Pace | null; keep: boolean; /** The words of a refused save are among these lines: this is all of it. */ took?: boolean;
  /** Another phone saved first: its review is shown beside these lines, also when the coach comes back to them (4.7). */ beside?: boolean;
  /** The saved revision this stands on, 0: none; and what was answered there. */ base: number; before: { aim: Aim | null; pace: Pace | null } | null; /** When it was last changed, in milliseconds. */ at: number;
};
/** What is known about the class while its review is made. */
export type DraftFacts = { children: Child[]; everyone: Child[]; activities: Act[]; /** Keys the coach ticked: "we did it". */ done: string[]; skills: string[]; pack: string; topic: string | null; course: string | null; month: number | null; week: number | null; lesson: string | null };

/** Which unfinished review it is, for the phone's own store. */
export const rootOf = (d: ReviewDraft): string => d.root ?? d.id;
export const newDraft = (about: ReviewClass, id = newId()): ReviewDraft => ({ id, root: id, class: about, step: 'choose', mode: null, words: '', sounds: [], lines: [], offered: null, ideas: {}, gone: [], aim: null, pace: null, keep: false, base: 0, before: null, at: 0 });
/** "Add more to this review": the same review, on the revision that was read. */
export const onSaved = (d: ReviewDraft, row: ClassMemoryRow | null): ReviewDraft => (row?.review ? { ...d, id: row.review.id, base: row.review.revision, before: { aim: row.review.aim, pace: row.review.pace } } : d);
export const secondsOf = (d: ReviewDraft): number => Math.round(d.sounds.reduce((n, s) => n + s.seconds, 0));

export const plainLine = (o: Partial<DraftLine> & Pick<DraftLine, 'section' | 'source'>): DraftLine => ({ id: newId(), student: null, text: '', quote: null, from: null, at: null, on: true, edited: false, guess: false, ask: [], unknown: false, said: null, key: null, activity: null, worked: null, skills: [], theme: null, safety: null, ...o });
const safetyIn = (quote: string | null | undefined, text: string) => safetyOfText(text) ?? (quote ? safetyOfText(quote) : null);
/** What stays when the words are sorted or spoken again. */
export const standing = (l: DraftLine): boolean => !!l.waiting || !!l.own || l.source === 'tapped' || l.source === 'added';
/** Something was said, written, tapped or moved: worth asking about before it goes. */
export const worthKeeping = (d: ReviewDraft): boolean => d.sounds.length > 0 || !!d.words.trim() || d.lines.some(l => !l.waiting || l.touched || !l.on) || !!d.aim || !!d.pace || d.gone.length > 0 || Object.keys(d.ideas).length > 0;
/** Moments recorded in this class that wait for the review. */
export const waitingLines = (row: ClassMemoryRow | null): DraftLine[] => (!row || row.review ? [] : [
  ...row.notes.map(n => plainLine({ id: n.id, section: n.section, student: n.student, text: n.body, quote: n.quote, at: n.at_seconds, source: n.source, edited: n.edited, activity: n.activity_key ? { key: n.activity_key, name: n.activity_name ?? '' } : null, worked: n.worked, skills: n.skills.map(({ skill, value }) => ({ skill, value })), safety: n.safety, waiting: true, capture: n.capture })),
  ...row.reflections.map(n => plainLine({ id: n.id, section: 'you', text: n.body, quote: n.quote, at: n.at_seconds, source: n.source, theme: n.theme, safety: safetyIn(n.quote, n.body) /* My teaching keeps no mark */, waiting: true, capture: n.capture })),
]);

/** An unfinished review opened again: moments kept since join it, those deleted meanwhile leave it. */
export function withMoments(d: ReviewDraft, row: ClassMemoryRow | null): ReviewDraft {
  if (d.step === 'choose' && !d.lines.length) return { ...d, lines: waitingLines(row) };
  const now = waitingLines(row), there = new Set(now.map(l => l.id)), have = new Set([...d.lines.map(l => l.id), ...d.gone]);
  return { ...d, lines: [...d.lines.filter(l => !l.waiting || there.has(l.id)), ...now.filter(l => !have.has(l.id))] };
}
/** The words of a refused save, once each, beside what is here already; what was taken out there stays out. */
export function withRefused(d: ReviewDraft, back: ReviewData): ReviewDraft {
  const gone = [...new Set([...d.gone, ...(back.review.removed ?? [])])], out = new Set(gone), sent = new Set([...back.lines, ...back.reflections].map(l => l.id)), here = new Set(d.lines.filter(l => !l.waiting || l.touched).map(l => l.id)), fits = (l: { id: string }) => !here.has(l.id) && !out.has(l.id);
  const lines = [...d.lines.filter(l => !out.has(l.id) && (here.has(l.id) || !sent.has(l.id))),
    ...back.lines.filter(fits).map(l => plainLine({ id: l.id, own: true, section: l.section, student: l.student ?? null, text: l.body, quote: l.quote ?? null, at: l.at_seconds ?? null, source: l.source, edited: !!l.edited, activity: l.activity_key ? { key: l.activity_key, name: l.activity_name ?? '' } : null, worked: l.worked ?? null, skills: back.skills.filter(s => s.note === l.id).map(s => ({ skill: s.skill, value: s.value })), safety: l.safety ?? null })),
    ...back.reflections.filter(fits).map(l => plainLine({ id: l.id, own: true, section: 'you', text: l.body, quote: l.quote ?? null, at: l.at_seconds ?? null, source: l.source, theme: l.theme ?? null, safety: safetyIn(l.quote, l.body) }))];
  return { ...d, lines, gone, took: true, aim: d.aim ?? back.review.aim ?? null, pace: d.pace ?? back.review.pace ?? null, mode: d.mode ?? back.review.mode, step: d.step === 'choose' ? 'review' : d.step };
}
/** Another phone saved first: its review is the one this stands on now. Moments nobody touched are in it already; what the coach took out or changed here still counts. */
export function onNewer(d: ReviewDraft, row: ClassMemoryRow | null): ReviewDraft {
  return onSaved({ ...d, beside: !!row?.review, gone: [...new Set([...d.gone, ...d.lines.filter(l => l.waiting && !l.on).map(l => l.id)])], lines: d.lines.flatMap(l => (!l.waiting ? [l] : l.on && l.touched ? [{ ...l, waiting: false, own: true }] : [])) }, row);
}
/** The review was deleted, and the moments in it with it: a new one, with everything the coach said or changed here. */
export const onDeleted = (d: ReviewDraft): ReviewDraft => ({ ...onNewer(d, null), id: newId(), base: 0, before: null });
/** Where an added idea came from. A fixed rule's is the coach's own once they add it; only the service's is AI's, with the words behind it (15039). */
const ideaFrom = (d: ReviewDraft, i: Idea): { source: 'ai_idea' | 'added'; quote: string | null } => { const why = d.lines.find(l => l.id === i.line); return i.ai ? { source: 'ai_idea', quote: why?.quote ?? why?.text ?? null } : { source: 'added', quote: null }; };
/** Words or sounds that Record handed over join what is here. They are prepared by a tap; lines that stand already stay. */
export function withHanded(d: ReviewDraft, given: { words?: string; sounds?: readonly DraftSound[] }, f: Pick<DraftFacts, 'children'>, t: Words): ReviewDraft {
  if (!given.sounds?.length && !given.words?.trim()) return d;
  const was: ReviewDraft = d.step !== 'review' ? d : { ...d, words: '', offered: null, ideas: {}, sounds: d.sounds.map(s => ({ ...s, done: true })), lines: [...d.lines.map(l => (standing(l) ? l : { ...l, own: true })), ...chosen(d, f, t).map(i => plainLine({ section: 'next', text: i.text, own: true, ...ideaFrom(d, i) }))] };
  const sounds = [...was.sounds, ...(given.sounds ?? [])], open = sounds.some(s => !s.done), next = { ...was, sounds, words: [was.words.trim(), given.words?.trim() ?? ''].filter(Boolean).join('\n') };
  return open ? { ...next, step: 'hear', mode: sounds.some(s => s.fromFile) ? 'file' : 'voice' } : { ...next, step: 'write', mode: 'write' };
}
/** The moments as the first page shows them: one for each recording. */
export type WaitingMoment = { key: string; text: string; ids: string[]; spoken: boolean };
export function momentsIn(lines: readonly DraftLine[]): WaitingMoment[] {
  const by = new Map<string, WaitingMoment>(); for (const l of lines) if (l.waiting) { const key = l.capture ?? l.id, m = by.get(key); if (m) m.ids.push(l.id); else by.set(key, { key, text: l.text, ids: [l.id], spoken: l.source === 'said' || l.source === 'ai_heard' }); } return [...by.values()];
}

/* ---------- what the coach does with the lines ---------- */
const change = (lines: readonly DraftLine[], id: string, f: (l: DraftLine) => DraftLine | null): DraftLine[] => lines.flatMap(l => { if (l.id !== id) return [l]; const next = f(l); return next ? [next] : []; });
export const tick = (lines: readonly DraftLine[], id: string): DraftLine[] => change(lines, id, l => ({ ...l, on: !l.on }));
export const addLine = (lines: readonly DraftLine[], section: DraftLine['section'], student: string | null): DraftLine[] => [...lines, plainLine({ section, student, source: 'added' })];
/** Done with a line that was being changed. Left empty it goes. */
export const editLine = (lines: readonly DraftLine[], id: string, text: string): DraftLine[] => change(lines, id, l => { const s = text.replace(/\s+/g, ' ').trim(); return !s ? null : s === l.text ? l : { ...l, text: s, touched: true, edited: l.edited || l.source !== 'added', safety: safetyOfText(s) ?? l.safety }; });
/** To another part of the review; to a child only with the child. My teaching has a table of its own: a moment that goes there or comes from there is taken out and put in anew. */
export function moveLine(d: ReviewDraft, id: string, section: DraftLine['section'], student: string | null = null): ReviewDraft {
  const l = d.lines.find(x => x.id === id); if (!l || (section === 'student') !== !!student || (l.section === section && l.student === student)) return d;
  const anew = !!l.waiting && (section === 'you') !== (l.section === 'you'), next: DraftLine = { ...l, ...(anew && { id: newId(), waiting: false, own: true, capture: null }), touched: true, safety: l.safety ?? safetyIn(l.quote, l.text), section, student, guess: false, said: null, key: null, skills: section === 'student' ? l.skills : [], worked: section === 'class' ? l.worked : null, theme: section === 'you' ? l.theme ?? themeOf(l.quote ?? l.text) : null };
  return { ...d, lines: d.lines.map(x => (x.id === id ? next : x)), ...(anew && { gone: [...d.gone, id] }) };
}
/** ▲, then ○, then gone. */
export const nextSkill = (lines: readonly DraftLine[], id: string, skill: string): DraftLine[] => change(lines, id, l => ({ ...l, touched: true, skills: l.skills.flatMap(s => (s.skill !== skill ? [s] : s.value === 'up' ? [{ skill, value: 'work' as SkillValue }] : [])) }));
const UP: SkillValue = 'up';
const TAPS = { joined: 'review.tap-joined', help: 'review.tap-help', quiet: 'review.tap-quiet' } as const;
export type ChildTap = keyof typeof TAPS;
export const tapChild = (lines: readonly DraftLine[], student: string, tap: ChildTap, t: Words): DraftLine[] => [...lines, plainLine({ section: 'student', student, source: 'tapped', text: t(TAPS[tap]), skills: tap === 'joined' ? [{ skill: 'Engagement', value: UP }] : [] })];
/** Worked, or did not; the same answer again takes it back. */
export function tapActivity(lines: readonly DraftLine[], activity: Act, worked: boolean, t: Words): DraftLine[] {
  const is = (l: DraftLine) => l.source === 'tapped' && !l.waiting && l.activity?.key === activity.key, had = lines.find(is), rest = lines.filter(l => !is(l));
  return had?.worked === worked ? rest : [...rest, plainLine({ section: 'class', source: 'tapped', activity, worked, text: t(worked ? 'review.act-worked' : 'review.act-not', { activity: activity.name }) })];
}
/** The ticked activities, all of them when none was ticked, without those the words already spoke of. */
export const activitiesToAsk = (d: Pick<ReviewDraft, 'lines'>, f: Pick<DraftFacts, 'activities' | 'done'>): Act[] => f.activities.filter(a => (!f.done.length || f.done.includes(a.key)) && !d.lines.some(l => l.source !== 'tapped' && l.worked !== null && l.activity?.key === a.key));

/* ---------- the save ---------- */
export const questions = (d: ReviewDraft): number => d.lines.filter(l => kindOf(l) === 'ask').length;
export const nextIdeas = (d: ReviewDraft, f: Pick<DraftFacts, 'children'>, t: Words): Idea[] => ideasFor(d.lines, f, t, d.offered?.filter(i => !d.lines.find(l => l.id === i.line)?.touched) /* its words were about the line as it was */).filter(i => d.ideas[i.key] !== 'hidden');
const kept = (d: ReviewDraft) => d.lines.filter(l => l.on && kindOf(l) === 'line' && !!l.text.trim()), chosen = (d: ReviewDraft, f: Pick<DraftFacts, 'children'>, t: Words) => nextIdeas(d, f, t).filter(i => d.ideas[i.key] === 'on');
/** What the button counts: lines, ideas, and the two answers. */
export const countKept = (d: ReviewDraft, f: Pick<DraftFacts, 'children'>, t: Words): number => kept(d).length + chosen(d, f, t).length + (d.aim ? 1 : 0) + (d.pace ? 1 : 0);
export function toSave(d: ReviewDraft, f: DraftFacts, t: Words): ReviewData {
  // A moment that nobody changed joins on the server by itself.
  const lines = kept(d), sent = lines.filter(l => !l.waiting || l.touched), removed = [...new Set([...d.gone, ...d.lines.filter(l => l.waiting && !l.on).map(l => l.id)])], cut = (s: string | null, n: number) => (s ? [...s].slice(0, n).join('') : null);
  const notes = sent.filter(l => l.section !== 'you').map((l): NoteLineIn => ({ id: l.id, section: l.section as NoteLineIn['section'], student: l.section === 'student' ? l.student : null, activity_key: l.activity?.key ?? null, activity_name: cut(l.activity?.name ?? null, 160), worked: l.section === 'class' && l.activity ? l.worked : null, body: cut(l.text.trim(), 500)!, source: l.source, quote: cut(l.quote, 500), at_seconds: l.at === null ? null : Math.floor(l.at), edited: l.edited, safety: l.safety }));
  const ideas = chosen(d, f, t).map((i): NoteLineIn => { const from = ideaFrom(d, i); return { id: ideaId(d, i.key), section: 'next', body: i.text, edited: false, ...from, quote: cut(from.quote, 500) }; });
  const about = new Set(lines.map(l => l.student));
  return {
    review: { id: d.id, session: d.class.session, mode: d.mode ?? 'taps', seconds: d.mode === 'voice' || d.mode === 'file' ? secondsOf(d) || null : null, aim: d.aim ?? d.before?.aim ?? null, pace: d.pace ?? d.before?.pace ?? null, topic: cut(f.topic, 200), course: f.course, course_month: f.month, course_week: f.week, lesson: cut(f.lesson, 120), ...(removed.length && { removed }) },
    lines: [...notes, ...ideas], skills: sent.filter(l => l.section === 'student').flatMap(l => l.skills.slice(0, 8).map(s => ({ note: l.id, pack: f.pack, skill: s.skill, value: s.value }))),
    reflections: sent.filter(l => l.section === 'you').map(l => ({ id: l.id, body: cut(l.text.trim(), 500)!, theme: l.theme, source: l.source, quote: cut(l.quote, 500), at_seconds: l.at === null ? null : Math.floor(l.at) })),
    base: d.base, shown: { batch: d.class.batch, className: d.class.name, startsAt: d.class.startsAt, endsAt: d.class.endsAt, children: Object.fromEntries(f.children.filter(c => about.has(c.id)).map(c => [c.id, c.name])) },
  };
}
/** An idea keeps its id, so that a second tap on Save sends the same request. */
const ideaIds = new Map<string, string>();
function ideaId(d: ReviewDraft, key: string): string { const k = `${d.id} ${key}`, id = ideaIds.get(k) ?? newId(); ideaIds.set(k, id); return id; }
