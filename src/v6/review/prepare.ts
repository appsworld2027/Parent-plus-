// "Prepare my review": only this sends anything away. Sound becomes words, words become lines. A review never depends on a service: without one the fixed rules sort on the phone (10-V6.6-CHANGES 4.3, 4.4, 4.7).
import { APP_WAITS_MS, LIMITS, type SortAnswer, type SortRequest, type WordsAnswer, type WordsPart } from '../../contracts/reviewAi';
import { childNamesOf } from '../../shared/childNames';
import { soundsLike } from '../../../supabase/functions/_shared/review/names';
import type { DraftFacts } from './draft';
import { partsOf } from './sound';
import { fromAnswer, sortWords, type Child, type DraftLine, type Idea, type SortContext } from './sort';

export type Heard = { id: string; seconds: number; sound: Blob; fromFile: boolean; own?: string };
/** Both throw with `code` of src/contracts/reviewAi.ts, or without one when nothing answered. */
export type Services = { words: (academy: string, sound: Blob) => Promise<WordsAnswer>; sort: (request: SortRequest) => Promise<SortAnswer>; online: () => boolean };
export type Problem = 'offline' | 'empty' | 'busy' | 'long' | 'error';
export type Prepared = { words: string; lines: DraftLine[]; offered: Idea[] | null; /** The words as they were heard, for the second of each line. */ parts: WordsPart[] };
type Ask = { academy: string; sounds: readonly Heard[]; /** What was heard already, by sound: a second try asks only for the rest. */ heard?: Map<string, Promise<WordsAnswer>>; typed: string; /** The coach left meanwhile: nothing more is sent. */ stopped?: () => boolean; way: 'said' | 'wrote'; facts: DraftFacts; coach: string; /** So many of the three steps are done: the words are there, the names stand beside the class list. */ onStep?: (done: 1 | 2) => void };

const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');
const PROBLEM: Record<string, Problem> = { NO_WORDS: 'empty', LIMIT: 'busy', BUSY: 'busy', TOO_LONG: 'long', TOO_LARGE: 'long' };
const names = (c: Child) => childNamesOf([c]).map(n => (typeof n === 'string' ? n : n.name)).slice(0, LIMITS.names);
const inTime = <T,>(work: Promise<T>, ms: number): Promise<T> => { let late: ReturnType<typeof setTimeout>; return Promise.race([work, new Promise<never>((_, no) => { late = setTimeout(() => no(new Error('Too slow')), ms); })]).finally(() => clearTimeout(late)); };

export async function prepare(ask: Ask, services: Services): Promise<Prepared | { problem: Problem }> {
  let words = ask.typed.trim(), parts: WordsPart[] = []; const stopped = () => !!ask.stopped?.();
  if (ask.way === 'said' && ask.sounds.length) {
    if (!services.online() && !ask.sounds.every(s => s.own)) return { problem: 'offline' };
    let before = 0; const texts: string[] = []; parts = [];
    for (const s of ask.sounds) {
      const from = texts.length, first = parts.length, along = () => { texts.length = from; parts.length = first; texts.push(s.own!); parts.push({ at: before, text: s.own! }); };
      if (!services.online()) along(); else try {
        const cut = await partsOf(s.sound);
        for (const [n, p] of cut.entries()) {
          const key = `${s.id} ${n}`; let asked = ask.heard?.get(key); if (!asked) { if (stopped()) return { problem: 'error' }; asked = services.words(ask.academy, p.sound).catch(e => { if (codeOf(e) !== 'NO_WORDS') { ask.heard?.delete(key); throw e; } return { text: '', parts: [] }; }); ask.heard?.set(key, asked); /* also while it is on its way: left and prepared again, one sound is asked for once */ }
          const a = await asked;
          if (a.text.trim()) { texts.push(a.text); parts.push(...a.parts.map(x => ({ ...x, at: x.at + before + p.at }))); }
        }
        if (texts.length === from && s.own) along();
      } catch (e) { if (s.own && !stopped()) along(); else return { problem: services.online() ? PROBLEM[codeOf(e)] ?? 'error' : 'offline' }; }
      before += s.seconds;
    }
    words = [words, ...texts].filter(Boolean).join(' ').trim(); if (!words) return { problem: 'empty' };
  }
  if (!words) return { problem: 'empty' }; if (stopped()) return { problem: 'error' };
  return { words, parts, ...(await sorted(ask, words, parts, services)) };
}
const bare = (t: string) => t.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** What only one listener heard (review-words) is shown on its line. A line of which hardly a word is sure waits for the coach's tick, and a child whose name is unsure is a marked guess. */
export function doubted(lines: readonly DraftLine[], parts: readonly WordsPart[], children: readonly Child[] = []): DraftLine[] {
  if (!parts.some(p => p.unsure?.length)) return [...lines]; let end = 0; const at = parts.map(p => { const from = end; end += p.text.length + 1; return { from, to: end, unsure: p.unsure ?? [] }; });
  return lines.map(l => {
    if (!l.quote || l.from === null) return l; const from = l.from, to = from + l.quote.length, doubt = new Set(at.filter(p => p.from < to && p.to > from).flatMap(p => p.unsure)), said = bare(l.quote), unsure = [...new Set(said.filter(w => doubt.has(w)))]; if (!unsure.length) return l;
    const next = { ...l, unsure }, child = children.find(c => c.id === l.student), own = new Set(child ? names(child).flatMap(bare).map(soundsLike) : []), name = unsure.find(w => own.has(soundsLike(w)));
    return { ...next, ...(name && !l.guess && !l.safety && { guess: true, said: name }), ...(said.filter(w => doubt.has(w)).length > said.length * 2 / 3 && { on: false }) };
  });
}
/** The words sorted, again too when the coach has changed them. `parts`: as long as the words are the ones that were heard. */
export async function sorted(ask: Omit<Ask, 'sounds' | 'typed' | 'heard'>, words: string, parts: readonly WordsPart[], services: Services): Promise<Pick<Prepared, 'lines' | 'offered'>> {
  const f = ask.facts, whole = parts.map(p => p.text).join(' ') === words;
  const second = (from: number) => { if (!whole) return null; let end = 0, at: number | null = null; for (const p of parts) { if (from >= end) at = p.at; end += p.text.length + 1; } return at; };
  const unsure = (l: DraftLine[]) => (whole ? doubted(l, parts, f.children) : l), ctx: SortContext = { children: f.children, everyone: f.everyone, activities: f.activities, skills: f.skills, way: ask.way, second };
  // The phone's own rules first: they match the names with the class list, and stand ready when the service does not answer.
  ask.onStep?.(1); const own = sortWords(words, ctx); ask.onStep?.(2);
  if (!ask.stopped?.() && services.online() && words.length <= LIMITS.words) try {
    const answer = await inTime(services.sort({ academy: ask.academy, words, way: ask.way, children: f.children.slice(0, LIMITS.children).map(c => ({ id: c.id, names: names(c) })), others: [ask.coach, ...f.everyone.map(c => c.name)].filter(Boolean).slice(0, LIMITS.others), activities: f.activities.slice(0, LIMITS.activities), skills: f.skills.slice(0, LIMITS.skills) }), APP_WAITS_MS.sort /* for every length (6.4) */);
    const got = fromAnswer(answer, words, ctx); if (got.lines.length) return { lines: unsure(got.lines), offered: got.ideas.length ? got.ideas : null };
  } catch { /* off, full, slow or refused: the rules below */ }
  return { lines: unsure(own), offered: null };
}
