// "Prepare my review": only this sends anything away. Sound becomes words, words become lines. A review never depends on a service: without one the fixed rules sort on the phone (10-V6.6-CHANGES 4.3, 4.4, 4.7).
import { APP_WAITS_MS, LIMITS, type SortAnswer, type SortRequest, type WordsAnswer, type WordsPart } from '../../contracts/reviewAi';
import { childNamesOf } from '../../shared/childNames';
import type { DraftFacts } from './draft';
import { fromAnswer, sortWords, type Child, type DraftLine, type Idea, type SortContext } from './sort';

export type Heard = { id: string; seconds: number; sound: Blob; fromFile: boolean };
/** Both throw with `code` of src/contracts/reviewAi.ts, or without one when nothing answered. */
export type Services = { words: (academy: string, sound: Blob) => Promise<WordsAnswer>; sort: (request: SortRequest) => Promise<SortAnswer>; online: () => boolean };
export type Problem = 'offline' | 'empty' | 'busy' | 'long' | 'error';
export type Prepared = { words: string; lines: DraftLine[]; offered: Idea[] | null };
type Ask = { academy: string; sounds: readonly Heard[]; typed: string; way: 'said' | 'wrote'; facts: DraftFacts; coach: string };

const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');
const PROBLEM: Record<string, Problem> = { NO_WORDS: 'empty', LIMIT: 'busy', BUSY: 'busy', TOO_LONG: 'long', TOO_LARGE: 'long' };
const names = (c: Child) => childNamesOf([c]).map(n => (typeof n === 'string' ? n : n.name)).slice(0, LIMITS.names);
const inTime = <T,>(work: Promise<T>, ms: number): Promise<T> => { let late: ReturnType<typeof setTimeout>; return Promise.race([work, new Promise<never>((_, no) => { late = setTimeout(() => no(new Error('Too slow')), ms); })]).finally(() => clearTimeout(late)); };

export async function prepare(ask: Ask, services: Services): Promise<Prepared | { problem: Problem }> {
  let words = ask.typed.trim(), parts: WordsPart[] = [];
  if (ask.way === 'said' && ask.sounds.length) {
    if (!services.online()) return { problem: 'offline' };
    let before = 0; const texts: string[] = []; parts = [];
    for (const s of ask.sounds) {
      try { const a = await services.words(ask.academy, s.sound); texts.push(a.text); parts.push(...a.parts.map(p => ({ ...p, at: p.at + before }))); }
      catch (e) { if (codeOf(e) !== 'NO_WORDS') return { problem: services.online() ? PROBLEM[codeOf(e)] ?? 'error' : 'offline' }; }
      before += s.seconds;
    }
    words = texts.join(' ').trim(); if (!words) return { problem: 'empty' };
  }
  if (!words) return { problem: 'empty' };
  return { words, ...(await sorted(ask, words, parts, services)) };
}
/** The words sorted, again too when the coach has changed them. `parts`: as long as the words are the ones that were heard. */
export async function sorted(ask: Omit<Ask, 'sounds' | 'typed'>, words: string, parts: readonly WordsPart[], services: Services): Promise<Pick<Prepared, 'lines' | 'offered'>> {
  const f = ask.facts, whole = parts.map(p => p.text).join(' ') === words;
  const second = (from: number) => { if (!whole) return null; let end = 0, at: number | null = null; for (const p of parts) { if (from >= end) at = p.at; end += p.text.length + 1; } return at; };
  const ctx: SortContext = { children: f.children, everyone: f.everyone, activities: f.activities, skills: f.skills, way: ask.way, second };
  if (services.online() && words.length <= LIMITS.words) try {
    const answer = await inTime(services.sort({ academy: ask.academy, words, way: ask.way, children: f.children.slice(0, LIMITS.children).map(c => ({ id: c.id, names: names(c) })), others: [ask.coach, ...f.everyone.map(c => c.name)].filter(Boolean).slice(0, LIMITS.others), activities: f.activities.slice(0, LIMITS.activities), skills: f.skills.slice(0, LIMITS.skills) }), APP_WAITS_MS.sort);
    const got = fromAnswer(answer, words, ctx); if (got.lines.length) return { lines: got.lines, offered: got.ideas.length ? got.ideas : null };
  } catch { /* off, full, slow or refused: the rules below */ }
  return { lines: sortWords(words, ctx), offered: null };
}
