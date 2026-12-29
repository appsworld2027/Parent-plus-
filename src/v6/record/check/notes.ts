// Fill in the notes (V6.6-CHG-35): asks for the notes of one video and puts them in front of the coach. The prototype's aiRun and aiFill, with the app's own services (src/contracts/reviewAi.ts).
// Nothing is asked before the coach taps, nothing without the parents' yes, and nothing that comes back is final: the server checked it, and it is checked once more here (V6-R-79 to 81). Pure: the services are given.
import { LIMITS, type AiActivity, type AiChild, type MomentAnswer, type MomentRequest, type MomentWho, type ReviewAiError, type WordsAnswer } from '../../../contracts/reviewAi';
import type { CheckValues, Point } from './types';

export type Problem = 'who' | 'agree' | 'none' | 'busy' | 'pic' | 'bad';
export type Still = { /** Whole second of the video. */ at: number; blob: Blob };
export type NotesAsk = {
  /** The video in memory. */ video: string; /** Its sound, taken out on the phone. */ sound: Blob | null; seconds: number; academy: string;
  /** Who can be seen, with the parent's answer about AI notes. */ who: { id: string; agreed: boolean }[]; none: boolean; said: string; wrote: string;
  subject: string; theme: string; activity: AiActivity | null; skills: string[]; children: AiChild[]; others: string[];
};
export type NotesIO = {
  stills: (video: string, at: number[], signal: AbortSignal) => Promise<Still[]>; words: (a: { academy: string; sound: Blob; moment: MomentWho }, signal: AbortSignal) => Promise<WordsAnswer>;
  notes: (a: { request: MomentRequest; pictures: Blob[] }, signal: AbortSignal) => Promise<MomentAnswer>;
};
/** `said`: the words of the sound, for What was said; null: the coach's own stand there already, or there were none. */
export type NotesEnd = { answer: MomentAnswer; said: string | null } | { problem: Problem; ids?: string[]; said?: string };

/** Early, middle and late. */
export const stillTimes = (seconds: number): number[] => { const s = Math.max(0, Math.floor(seconds)), n = Math.min(LIMITS.pictures, Math.max(1, s)); return [...new Set(Array.from({ length: n }, (_, i) => Math.floor(s * (i + 0.5) / n)))]; };
const PROBLEMS: Partial<Record<ReviewAiError, Problem>> = { OFF: 'none', SETUP: 'none', LIMIT: 'busy', BUSY: 'busy', UNAVAILABLE: 'busy', NO_AGREEMENT: 'agree', WHO: 'who', NOT_YOURS: 'none' };
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '') as ReviewAiError, problemOf = (e: unknown): Problem => PROBLEMS[codeOf(e)] ?? 'bad';
const texts = (list: unknown, more: (x: Record<string, unknown>) => boolean = () => true) => list === undefined || list === null || (Array.isArray(list) && list.every(x => !!x && typeof x === 'object' && typeof (x as { text?: unknown }).text === 'string' && more(x as Record<string, unknown>)));
const skillList = (list: unknown) => list === undefined || list === null || (Array.isArray(list) && list.every(s => !!s && typeof s === 'object' && typeof (s as { skill?: unknown }).skill === 'string'));
/** An answer of another shape is no answer (15103). */
const usable = (a: MomentAnswer | null | undefined) => !!a && typeof a === 'object' && texts(a.story) && texts(a.points, p => skillList(p.skills)) && texts(a.ideas) && ((a.story?.length ?? 0) > 0 || (a.points?.length ?? 0) > 0);

/** null: stopped. `step` 0: stills and sound; 1: the notes. */
export async function writeNotes(a: NotesAsk, io: NotesIO, signal: AbortSignal, step: (n: 0 | 1) => void): Promise<NotesEnd | null> {
  if (!a.who.length && !a.none) return { problem: 'who' }; const no = a.who.filter(w => !w.agreed).map(w => w.id); if (no.length) return { problem: 'agree', ids: no };
  const seconds = Math.max(0, Math.floor(a.seconds)), visible = a.who.map(w => w.id), moment = { visible, none: a.none }; step(0);
  let stills: Still[]; try { stills = (await io.stills(a.video, stillTimes(seconds), signal)).slice(0, LIMITS.pictures); if (!stills.length) throw new Error('No picture'); } catch { return signal.aborted ? null : { problem: 'pic' }; }
  if (signal.aborted) return null;
  // The words the coach put there count; the sound is sent only when there are none. Without them the pictures are enough.
  let heard = '', sure = ''; if (!a.said.trim() && a.sound && a.sound.size <= LIMITS.audioBytes) try { const w = await io.words({ academy: a.academy, sound: a.sound, moment }, signal), doubtful = (p: WordsAnswer['parts'][number]) => !!p.other || (p.unsure?.length ?? 0) > p.text.split(/\s+/).length * 2 / 3; /* A piece the listeners heard differently goes to the coach marked, and no notes are made from it. */ if (w.parts?.some(doubtful)) { heard = w.parts.map(p => (doubtful(p) ? `${p.text} (?)` : p.text)).join(' ').trim(); sure = w.parts.filter(p => !doubtful(p)).map(p => p.text).join(' ').trim(); } else sure = heard = w.text.trim(); } catch (e) { if (signal.aborted) return null; const p = problemOf(e); if (p === 'agree' || p === 'who') return { problem: p }; }
  if (signal.aborted) return null; step(1); const kept = heard ? { said: heard } : {};
  try {
    const answer = await io.notes({ request: { academy: a.academy, at: stills.map(s => s.at), seconds, said: (a.said.trim() || sure).slice(0, LIMITS.words), wrote: a.wrote.trim().slice(0, LIMITS.words), subject: a.subject, theme: a.theme, activity: a.activity, skills: a.skills, children: a.children, others: a.others, visible, none: a.none }, pictures: stills.map(s => s.blob) }, signal);
    if (signal.aborted) return null; return usable(answer) ? { answer, said: heard || null } : { problem: 'bad', ...kept };
  } catch (e) { return signal.aborted ? null : { problem: problemOf(e), ...kept }; }
}

/** The prototype's own list: never about a child, whoever writes it (V6-R-83). */
const NEVER = /\bmaster|\bscore|\bdiagnos|\bautis|\badhd\b|\boverweight\b|\bfat\b|\d\s?%/i;
const clean = (s: unknown, most: number) => { const c = [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim(); return c.charAt(0).toLocaleUpperCase() + c.slice(1); }, low = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** Puts the notes into the fields. `v.said` holds the words of the sound already. */
export function putNotes(v: CheckValues, a: MomentAnswer, seconds: number, newId: () => string): CheckValues {
  const end = Math.max(0, Math.floor(seconds)), second = (n: unknown) => Math.max(0, Math.min(end, Math.floor(Number(n)) || 0)), good = (s: string) => !!s && !NEVER.test(s), material = low(`${v.said} ${v.words}`), one = v.who.length === 1 ? v.who[0] : null;
  const story = (a.story ?? []).slice(0, LIMITS.story).map(s => ({ at: second(s.at), text: clean(s.text, LIMITS.line) })).filter(s => good(s.text)).sort((x, y) => x.at - y.at);
  const points = (a.points ?? []).slice(0, LIMITS.points).map((p, i) => {
    const saw = p.source !== 'ai_heard', quote = saw ? '' : clean0(p.quote), body = clean(p.text, LIMITS.line); if (!good(body) || (!saw && (!quote || !material.includes(low(quote))))) return null;
    return { i, point: { id: newId(), body, source: saw ? 'ai_saw' : 'ai_heard', at: saw ? second(p.at) : null, quote, student: saw ? (p.student && p.student === one ? one : null) : p.student ?? null, ...(!saw && p.student && p.guess && { guess: true }), skills: (p.skills ?? []).slice(0, LIMITS.skillsOfLine), on: true, edited: false, safety: p.safety ?? null } satisfies Point };
  }).filter(p => p !== null);
  const ideas = (a.ideas ?? []).slice(0, LIMITS.momentIdeas).flatMap((x): Point[] => { const from = points.find(p => p.i === x.point)?.point, body = clean(x.text, LIMITS.line); return !from || from.safety || !good(body) ? [] : [{ id: newId(), body, source: 'ai_idea', at: null, quote: from.body, student: null, skills: [], on: false, edited: false, safety: null }]; });
  const written = story.map(s => `${time(s.at)} ${s.text}${/[.!?।]$/.test(s.text) ? '' : '.'}`).join('\n'), before = v.aiWords && v.words.includes(v.aiWords) ? v.words.replace(v.aiWords, () => '').trim() : v.words.trim(), title = clean(a.title, LIMITS.title);
  const named = !v.title.trim() || v.title === v.aiTitle, use = named && good(title) ? title : null;
  return { ...v, words: [before, written].filter(Boolean).join('\n').slice(0, 3000), aiWords: written, points: [...points.map(p => p.point), ...ideas], progress: false, title: use ?? v.title, aiTitle: use ?? v.aiTitle };
}
const clean0 = (s: unknown) => [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, LIMITS.quote).join('');

/** Done changing a point: an empty one is gone, another text says "You edited". */
export const changePoint = (points: readonly Point[], id: string, body: string): Point[] => points.flatMap(p => (p.id !== id ? [p] : !body.trim() ? [] : [{ ...p, edited: p.edited || body.trim() !== p.body, body: body.trim() }]));
/** "Not Aarav": the point stays, and is nobody's. */
export const notThisChild = (points: readonly Point[], id: string): Point[] => points.map(p => (p.id !== id ? p : { ...p, student: null, guess: false, skills: [] }));
/** Needs practice, then nothing. */
export const cyclePointSkill = (points: readonly Point[], id: string, skill: string): Point[] => points.map(p => (p.id !== id ? p : { ...p, skills: p.skills.flatMap(s => (s.skill !== skill ? [s] : s.value === 'up' ? [{ skill, value: 'work' as const }] : [])) }));
