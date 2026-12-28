// Check and choose (V6.6-CHG-34): where it starts, what Save still asks for, and exactly what is saved. The prototype's crDest, crKeep, crWhat, crSave and momNotes. Pure.
import { CLASS_REVIEW_LIMITS, type CaptureIn, type NoteLineIn, type NoteSkillIn, type ReflectionIn, type SafetyKind, type SkillValue } from '../../../contracts/classReview';
import type { AppTextKey, Words } from '../../../library';
import { classmates, type KnownChild } from '../../memory/names';
import { skillsIn, themeOf } from '../../review/sort';
import type { RecordAsk } from '../../shell/sheets';
import { safetyOf } from '../../../../supabase/functions/_shared/review/safe';
import type { Agreement, Around, CheckValues, Point, Purpose, Skill, Taken } from './types';

const MODES = { audio: 'check.kind-audio', video: 'check.kind-video', photo: 'check.kind-photo', file: 'check.kind-file', text: 'check.kind-text' } as const satisfies Record<Taken['mode'], AppTextKey>;
export const kindName = (mode: Taken['mode'], t: Words): string => t(MODES[mode]);
/** The original is here and is a picture of something. */
export const visible = (t: Pick<Taken, 'mode' | 'lost'>): boolean => (t.mode === 'photo' || t.mode === 'video') && !t.lost;
const spoken = (t: Pick<Taken, 'mode'>) => t.mode === 'audio' || t.mode === 'text';
/** A voice recording or words about a class can become its review. */
export const canReview = (t: Pick<Taken, 'mode'>, a: Around): boolean => !!a.class && a.kids.length > 0 && !a.fromReview && spoken(t);
/** "Class", for this recording: a voice recording of a class that has no review yet begins as its review. */
const classPurpose = (t: Pick<Taken, 'mode'>, a: Around): Purpose => (t.mode === 'audio' && canReview(t, a) && !a.class!.reviewed ? 'review' : 'class');
export const purposesFor = (a: Around): Exclude<Purpose, 'review'>[] => [...(a.class ? ['class' as const] : []), ...(a.fromReview ? [] : ['me' as const]), ...(a.kids.length ? ['student' as const] : []), ...(a.fromReview ? [] : ['keep' as const])];

export function startValues(t: Taken, a: Around, ask: Pick<RecordAsk, 'activity' | 'studentIds' | 'purpose'>): CheckValues {
  const asked = ask.purpose && purposesFor(a).includes(ask.purpose) ? (ask.purpose === 'class' ? classPurpose(t, a) : ask.purpose) : null;
  return { purpose: asked ?? (a.class ? classPurpose(t, a) : a.fromReview ? 'class' : 'keep'), activity: ask.activity ?? null, who: (ask.studentIds ?? []).filter(id => a.kids.some(k => k.id === id)), none: false, words: t.words ?? '', said: t.said ?? '', title: '', aiWords: '', aiTitle: '', points: [], skills: [], progress: false, keep: null, agreed: false, share: null };
}
/** The class was read again behind the page. Nothing touched yet (`started`: how it began): as if it had been known from the start. Else what the coach chose and wrote stays, but for what is not there: a child on a break, another class's activity and skills. `was`: the class at the last look. */
export function renewed(v: CheckValues, started: string | null, t: Taken, a: Around, ask: Parameters<typeof startValues>[2], was: { session: string | null; /** The memory had answered. */ remembered: boolean }): CheckValues {
  const first = startValues(t, a, ask); if (JSON.stringify({ ...v, share: null }) === started) return JSON.stringify({ ...first, share: null }) === started ? v : first;
  const here = (id: string) => a.kids.some(k => k.id === id), moved = (a.class?.sessionId ?? null) !== was.session, fits = !v.purpose || (v.purpose === 'review' ? canReview(t, a) : purposesFor(a).includes(v.purpose)); let next = v;
  if (!fits) next = { ...next, purpose: first.purpose };
  if (next.purpose === 'review' && !was.remembered && a.class?.reviewed) next = { ...next, purpose: 'class' }; // it began as one only because nobody knew yet
  for (const id of v.who) if (!here(id)) next = toggleWho(next, id);
  if (moved && (v.activity || v.skills.length)) next = { ...next, activity: a.activities.find(x => x.key === v.activity?.key) ?? null, skills: next.skills.filter(s => a.skills.includes(s.skill)) };
  return v.points.some(p => p.student && !here(p.student)) ? { ...next, points: next.points.map(p => (p.student && !here(p.student) ? { ...p, student: null, skills: [] } : p)) } : next;
}
export function choosePurpose(v: CheckValues, to: Exclude<Purpose, 'review'>, t: Taken, a: Around): CheckValues {
  return { ...v, purpose: to !== 'class' ? to : v.purpose === 'class' || v.purpose === 'review' ? v.purpose : classPurpose(t, a), none: to === 'student' && !visible(t) ? false : v.none };
}
export const toggleWho = (v: CheckValues, id: string): CheckValues => { const who = v.who.includes(id) ? v.who.filter(x => x !== id) : [...v.who, id]; return { ...v, who, none: false, skills: [], share: who.length === 1 ? v.share : null }; };
export const toggleNone = (v: CheckValues): CheckValues => ({ ...v, none: !v.none, who: [], skills: [], share: v.none ? null : v.share });
/** Going well, needs practice, nothing. */
const AFTER: Record<SkillValue, SkillValue | null> = { up: 'work', work: null };
export const tapSkill = (skills: readonly Skill[], skill: string): Skill[] => { const now = skills.find(s => s.skill === skill), next = now && AFTER[now.value]; if (!now) return skills.concat(newSkill(skill)); return skills.flatMap(s => (s !== now ? [s] : next ? [{ ...s, value: next }] : [])); };
const newSkill = (skill: string, value: SkillValue = 'up'): Skill => ({ skill, value });

const text = (s: string) => s.trim(), kept = (v: CheckValues): Point[] => v.points.filter(p => p.on && text(p.body));
/** The sound, or the chosen file, stays on this phone after Save. A video's own answer is yes, a class recording's no. */
export const keepsSound = (v: CheckValues, t: Taken): boolean => !!t.sound && !t.lost && (t.mode === 'audio' || t.mode === 'video' || t.mode === 'file') && v.purpose !== 'review' && (v.keep ?? (v.purpose === 'keep' || t.mode === 'video'));
/** Somebody may be heard in what stays. */
export const asksHeard = (v: CheckValues, t: Taken): boolean => keepsSound(v, t) && !(t.mode === 'video' && v.none);
/** Every child who can be seen and whose parent did not say yes. A question that could not be asked counts as no. */
export const refusedFor = (v: CheckValues, t: Taken, agreement: (id: string) => Agreement): string[] => (visible(t) ? v.who.filter(id => agreement(id) !== 'yes') : []);
/** The skills under "What did (child) show": one child, about the class or the child, and no key point says it already. */
export const showsSkills = (v: CheckValues, a: Around): boolean => v.who.length === 1 && (v.purpose === 'student' || v.purpose === 'class') && a.skills.length > 0 && !v.points.some(p => p.on && p.skills.length);

/** Why Save is off; null: it can be saved. `share`: what lane G still asks for, null when nothing. */
export function missing(v: CheckValues, t: Taken, a: Around, { writing, changing, agreement, share }: { writing: boolean; changing: boolean; agreement: (id: string) => Agreement; share: AppTextKey | null }): AppTextKey | null {
  if (writing) return 'check.why-writing'; if (changing) return 'check.why-changing';
  if (v.purpose === 'review') return text(v.words) || t.sound ? null : 'check.why-your-words';
  if (!v.purpose) return 'check.why-purpose'; if (v.purpose === 'student' && !v.who.length) return 'check.why-student';
  const sees = visible(t); if (sees && !v.who.length && !v.none) return 'check.why-seen'; const refused = refusedFor(v, t, agreement); if (refused.some(id => agreement(id) !== 'asking')) return 'check.why-not-agreed';
  const said = !!text(v.words) || kept(v).length > 0 || (showsSkills(v, a) && v.skills.length > 0), stays = keepsSound(v, t);
  if (!said && !stays) return sees || t.mode === 'text' || t.lost ? 'check.why-words' : 'check.why-words-or-original';
  if (asksHeard(v, t) && !v.agreed) return 'check.why-heard'; return share ?? (refused.length ? 'check.finding-class' : null);
}

const shown = (a: Around, id: string) => a.kids.find(k => k.id === id)?.shown ?? '', letters = (s: string, n: number) => [...s].slice(0, n).join('').trim(), capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
/** What it is called when the coach gives no title. */
export function nameOf(v: CheckValues, t: Taken, a: Around, say: Words): string {
  const own = v.purpose !== 'keep' && v.purpose !== 'me', kind = kindName(t.lost ? 'text' : t.mode, say), about = v.who.length ? shown(a, v.who[0]) : '';
  return letters(text(v.title) || (own && v.activity ? (v.who.length === 1 ? say('check.name-with', { activity: v.activity.name, name: about }) : v.activity.name) : v.purpose === 'student' && about ? say('check.name-about', { kind, name: about }) : own && a.class ? `${kind}, ${a.class.name}` : kind), CLASS_REVIEW_LIMITS.title);
}

/** Cut between sentences, so that the pieces with a space between them are the words again. */
export function pieces(words: string, most: number = CLASS_REVIEW_LIMITS.body): string[] {
  const out: string[] = []; let now = ''; const size = (s: string) => [...s].length;
  const add = (part: string) => { if (!now) now = part; else if (size(now) + 1 + size(part) <= most) now += ` ${part}`; else { out.push(now); now = part; } };
  for (const sentence of text(words).split(/(?<=[.!?।])\s+/)) { if (size(sentence) <= most) { add(sentence); continue; } for (const word of sentence.split(/\s+/)) { let rest = word; while (size(rest) > most) { add([...rest].slice(0, most).join('')); rest = [...rest].slice(most).join(''); } if (rest) add(rest); } }
  if (now) out.push(now); return out;
}
const STAMP = /(^|\n)\d+:\d\d /g, /** The server's rule, so phone and server say the same of a sentence. */ safetyIn = (s: string): SafetyKind | null => safetyOf(s);
type Said = { body: string; quote: string | null; source: 'moment' | 'said' | 'ai_saw'; edited: boolean };
const joined = (...parts: string[]) => parts.map(text).filter(Boolean).join('\n');
/** "Use as my notes": the words go into the field, and stay known as said (15161). */
export const useSaid = (v: CheckValues): CheckValues => ({ ...v, words: joined(v.words, v.said).slice(0, CLASS_REVIEW_LIMITS.words), saidWords: joined(v.saidWords ?? '', v.said) });
const wordsOf = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], sentences = (s: string) => text(s).split(/(?<=[.!?।])\s+|\n+/).map(text).filter(Boolean);
/** Most of its words stand, in their order or not, in one sentence that was taken over. */
const wasSaid = (sentence: string, taken: readonly string[]) => { const mine = wordsOf(sentence); return mine.length > 0 && taken.some(t => { const there = new Set(wordsOf(t)); return mine.filter(w => there.has(w)).length / mine.length >= 0.6; }); };
/** The coach's own words, and beside them what they took over from the video. Taken over and changed is still said, and says that it was changed. */
function ownAndSaid(own: string, took: string): Said[] {
  const line = (source: 'moment' | 'said', edited: boolean) => (s: string): Said => ({ body: s, quote: s, source, edited }); if (!took) return pieces(own).map(line('moment', false));
  if (own.includes(took)) return [...pieces(own.replace(took, () => ' ')).map(line('moment', false)), ...pieces(took).map(line('said', false))];
  const taken = sentences(took), exact = new Set(taken), out: Said[] = []; // sentence by sentence; neighbours of one kind stay together
  for (const s of sentences(own)) { const said = wasSaid(s, taken), next = line(said ? 'said' : 'moment', said && !exact.has(s)), last = out[out.length - 1]; if (last && last.source === (said ? 'said' : 'moment') && [...last.body, ...s].length < CLASS_REVIEW_LIMITS.body) out[out.length - 1] = { ...next(`${last.body} ${s}`), edited: last.edited || next(s).edited }; else out.push(...pieces(s).map(next)); }
  return out;
}
/** "Keep only my words": what AI wrote about the picture goes with the picture. A line of AI's that the coach changed a little is still AI's. */
export function wordsAlone(v: CheckValues): CheckValues {
  const ai = text(v.aiWords), theirs = sentences(ai), words = !ai ? v.words : v.words.includes(ai) ? text(v.words.replace(ai, () => '')) : text(v.words.split('\n').filter(l => !wasSaid(l, theirs)).join('\n'));
  return { ...v, words, title: v.aiTitle && text(v.title) === text(v.aiTitle) ? '' : v.title, aiWords: '', aiTitle: '', points: [], progress: false, keep: null, share: null };
}
/** The words of the field: the coach's own, what was said, and what AI wrote into it, each under its own name (V6-R-80). */
function saidIn(v: CheckValues): Said[] {
  const ai = text(v.aiWords), all = text(v.words), whole = !!ai && all.includes(ai), own = !ai ? all : whole ? text(all.replace(ai, () => '')) : '', theirs = !ai ? '' : whole ? ai : all;
  const plain = (s: string) => text(s.replace(STAMP, '$1').replace(/\s*\n\s*/g, ' '));
  return [...ownAndSaid(own, text(v.saidWords ?? '')), ...pieces(plain(theirs)).map(s => ({ body: s, quote: null, source: 'ai_saw' as const, edited: !whole }))];
}
export type SaveRequest = { capture: CaptureIn; lines: NoteLineIn[]; skills: NoteSkillIn[]; reflections: ReflectionIn[] };
/** `everyone`: every child the academy has, for the rule about names. Asked once for each Save: a repeated one sends the same ids. */
export function saveRequest(v: CheckValues, t: Taken, a: Around, { academy, t: say, everyone, newId }: { academy: string; t: Words; everyone: readonly KnownChild[]; newId: () => string }): SaveRequest {
  const me = v.purpose === 'me', keep = v.purpose === 'keep', session = keep ? null : a.class?.sessionId ?? null, act = me || keep ? null : v.activity, points = kept(v).slice(0, CLASS_REVIEW_LIMITS.points), mode = t.lost ? 'text' as const : t.mode;
  const capture: CaptureIn = {
    id: t.id, academy, session, students: me || keep ? [] : v.who, mode, purpose: (v.purpose || 'keep') as CaptureIn['purpose'], title: nameOf(v, t, a, say), words: text(v.words),
    points: points.map(p => ({ body: letters(p.body, CLASS_REVIEW_LIMITS.body), source: p.source, quote: letters(p.quote, CLASS_REVIEW_LIMITS.quote) || null, at_seconds: p.at === null ? null : Math.floor(p.at) })),
    seconds: mode === 'text' || mode === 'photo' || t.seconds === null ? null : Math.floor(t.seconds), activity_key: act?.key ?? null, activity_name: act ? letters(act.name, CLASS_REVIEW_LIMITS.activityName) : null, has_sound: keepsSound(v, t), from_file: t.fromFile, /** The coach may have changed it since: it is still said (V6-R-80). */ with_ai: !!v.aiWords || points.some(p => p.source !== 'ai_idea' && p.source.startsWith('ai_')),
  };
  const lines: NoteLineIn[] = [], skills: NoteSkillIn[] = [], reflections: ReflectionIn[] = []; if (keep) return { capture, lines, skills, reflections };
  // On a child's line every other child is "a classmate". A name that cannot be taken out stays: the child's page never shows such a line (src/v6/memory).
  const own = (s: string, child: string | null) => letters(capital((child && classmates(s, everyone, child, say)) || s), CLASS_REVIEW_LIMITS.body);
  const line = (l: Pick<NoteLineIn, 'section' | 'body' | 'source'> & Partial<NoteLineIn>): NoteLineIn => { const next = l.section === 'next', made: NoteLineIn = { id: newId(), student: null, activity_key: next ? null : capture.activity_key, activity_name: next ? null : capture.activity_name, worked: null, quote: null, at_seconds: null, edited: false, safety: safetyIn(l.body), ...l }; lines.push(made); return made; };
  const mark = (note: string, all: readonly Skill[]) => { if (a.pack) for (const s of new Map(all.map(x => [x.skill.toLowerCase(), x])).values()) if (skills.filter(x => x.note === note).length < CLASS_REVIEW_LIMITS.skillsPerLine) skills.push({ note, pack: a.pack, ...s }); };
  const reflect = (l: Omit<ReflectionIn, 'id' | 'theme'>) => reflections.push({ id: newId(), theme: themeOf(l.body), ...l }), words = saidIn(v);
  if (me) {
    if (points.length) capture.points!.forEach(p => { if (p.source !== 'ai_idea') reflect({ body: p.body, source: p.source, quote: p.quote, at_seconds: p.at_seconds }); }); else words.forEach(w => reflect({ body: letters(capital(w.body), CLASS_REVIEW_LIMITS.body), source: w.source, quote: w.quote, at_seconds: null }));
    if (session) capture.points!.forEach(p => { if (p.source === 'ai_idea') line({ section: 'next', body: p.body, source: p.source, quote: p.quote }); }); return { capture, lines, skills, reflections };
  }
  if (!session) return { capture, lines, skills, reflections }; // no class: no line can stand anywhere
  const tapped = showsSkills(v, a) ? v.skills : [], one = v.who.length === 1 ? v.who[0] : null, about = v.purpose === 'student' ? v.who : [];
  const fromWords = (child: string) => words.map(w => line({ section: 'student', student: child, body: own(w.body, child), source: w.source, quote: w.quote, edited: w.edited, safety: safetyIn(w.quote ?? w.body) }));
  if (points.length) {
    points.forEach((p, i) => { const idea = p.source === 'ai_idea', child = idea ? null : p.student, sent = capture.points![i], l = line({ section: idea ? 'next' : child ? 'student' : 'class', student: child, body: own(p.body, child), source: p.source, quote: sent.quote, at_seconds: sent.at_seconds, edited: p.edited, safety: p.safety ?? safetyIn(p.body) }); if (child && v.progress) mark(l.id, p.skills); });
    about.filter(id => !lines.some(l => l.student === id)).forEach(fromWords);
  } else if (about.length) about.forEach(child => { const mine = fromWords(child); if (!tapped.length && about.length === 1) mine.forEach(l => mark(l.id, skillsIn(l.body, a.skills))); });
  else words.forEach(w => line({ section: 'class', body: own(w.body, null), source: w.source, quote: w.quote, edited: w.edited }));
  if (one && tapped.length) {
    let l = lines.find(x => x.student === one);
    if (!l) { l = line({ section: 'student', student: one, source: 'tapped', body: letters(capital(`${v.activity ? `${v.activity.name}: ` : ''}${tapped.map(s => say(s.value === 'up' ? 'check.going-well' : 'check.needs-practice', { skill: s.skill.toLowerCase() })).join(', ')}`), CLASS_REVIEW_LIMITS.body) }); lines.unshift(lines.pop()!); }
    mark(l.id, tapped);
  }
  return { capture, lines, skills, reflections };
}
