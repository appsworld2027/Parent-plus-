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
export type Prepared = { words: string; lines: DraftLine[]; offered: Idea[] | null; /** The words as they were heard, for the second and the unsure words of each line. */ parts: WordsPart[]; /** A recording, or a part of one, gave no words: the coach is told. */ missed: boolean };
type Ask = { academy: string; sounds: readonly Heard[]; /** What was heard already, by sound: a second try asks only for the rest. */ heard?: Map<string, Promise<WordsAnswer>>; typed: string; /** The coach left meanwhile: nothing more is sent. */ stopped?: () => boolean; way: 'said' | 'wrote'; facts: DraftFacts; coach: string; /** So many of the three steps are done: the words are there, the names stand beside the class list. */ onStep?: (done: 1 | 2) => void };

const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');
const PROBLEM: Record<string, Problem> = { NO_WORDS: 'empty', LIMIT: 'busy', BUSY: 'busy', TOO_LONG: 'long', TOO_LARGE: 'long' };
const names = (c: Child) => childNamesOf([c]).map(n => (typeof n === 'string' ? n : n.name)).slice(0, LIMITS.names);
const inTime = <T,>(work: Promise<T>, ms: number): Promise<T> => { let late: ReturnType<typeof setTimeout>; return Promise.race([work, new Promise<never>((_, no) => { late = setTimeout(() => no(new Error('Too slow')), ms); })]).finally(() => clearTimeout(late)); };

export async function prepare(ask: Ask, services: Services): Promise<Prepared | { problem: Problem }> {
  let words = ask.typed.trim(), parts: WordsPart[] = [], missed = false; const used = new Set<string>(); const stopped = () => !!ask.stopped?.();
  if (ask.way === 'said' && ask.sounds.length) {
    if (!services.online() && !ask.sounds.every(s => s.own)) return { problem: 'offline' };
    let before = 0; const texts: string[] = [];
    for (const s of ask.sounds) {
      const from = texts.length, first = parts.length, along = (unsure = false) => { texts.length = from; parts.length = first; texts.push(s.own!); parts.push({ at: before, text: s.own!, ...(unsure && { unsure: bare(s.own!) }) }); };
      if (!services.online()) along(); else try {
        const cut = await partsOf(s.sound); let silent = false;
        for (const [n, p] of cut.entries()) {
          const key = `${s.id} ${n}`; used.add(key); let asked = ask.heard?.get(key); if (!asked) { if (stopped()) return { problem: 'error' }; asked = services.words(ask.academy, p.sound).catch(e => { if (codeOf(e) !== 'NO_WORDS') { ask.heard?.delete(key); throw e; } return { text: '', parts: [] }; }); ask.heard?.set(key, asked); /* also while it is on its way: left and prepared again, one sound is asked for once */ }
          const a = await asked;
          if (a.text.trim()) { texts.push(a.text); parts.push(...a.parts.map(x => ({ ...x, at: x.at + before + p.at }))); } else silent = true;
        }
        /* The service heard nobody, this phone wrote words: one listener alone. */ if (texts.length === from && s.own) along(true); else missed ||= silent;
      } catch (e) { if (s.own && !stopped()) along(); else return { problem: services.online() ? PROBLEM[codeOf(e)] ?? 'error' : 'offline' }; }
      before += s.seconds;
    }
    // The words that were there already may come from an earlier recording: its marks stay.
    if (words) for (const [key, asked] of [...(ask.heard ?? [])].reverse()) if (!used.has(key)) { const was = await asked.catch(() => null); parts.unshift(...(was?.parts ?? []).filter(p => words.includes(p.text))); }
    words = [words, ...texts].filter(Boolean).join(' ').trim(); if (!words) return { problem: 'empty' };
  }
  if (!words) return { problem: 'empty' }; if (stopped()) return { problem: 'error' };
  return { words, parts, missed, ...(await sorted(ask, words, parts, services)) };
}
const WORD = /[\p{L}\p{M}\p{N}]+/gu, bare = (t: string) => t.normalize('NFC').match(WORD) ?? [];
type Said = { from: number; word: string; /** Null: the coach wrote it. */ part: WordsPart | null; unsure: boolean; also: string[] };
/** Each word that stands there now, beside the heard word it is. What the coach put before, behind or between is their own; from the end, because what was said last stands last. */
function saidIn(words: string, parts: readonly WordsPart[]): Said[] {
  const now = [...words.matchAll(WORD)].map((m): Said => ({ from: m.index, word: m[0].normalize('NFC'), part: null, unsure: false, also: [] })), heard = parts.flatMap(part => { const doubt = new Set(part.unsure); return bare(part.text).map((word, n, all) => ({ word, part, unsure: doubt.has(word), also: (part.also ?? []).filter(a => Math.min(Math.max(a.after, 1), all.length) === n + 1).map(a => a.text) })); });
  const d = Array.from({ length: now.length + 1 }, () => new Uint16Array(heard.length + 1)); for (let i = 1; i <= now.length; i++) for (let j = 1; j <= heard.length; j++) d[i][j] = now[i - 1].word === heard[j - 1].word ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
  for (let i = now.length, j = heard.length; i && j;) if (now[i - 1].word === heard[j - 1].word) { const { part, unsure, also } = heard[--j]; Object.assign(now[--i], { part, unsure, also }); } else if (d[i][j - 1] >= d[i - 1][j]) j--; else i--;
  return now;
}
/** The marks of a draft that was kept: its lines have them, the recording's words are gone. */
export const heardIn = (lines: readonly DraftLine[]): WordsPart[] => [...new Map(lines.flatMap(l => (l.quote && l.from !== null && !l.own ? [[l.from, l] as const] : [])))].sort(([a], [b]) => a - b).map(([, l]) => { const own = new Set(bare(l.quote!)), all = lines.filter(x => x.from === l.from && x.quote === l.quote).flatMap(x => x.unsure ?? []), unsure = [...new Set(all.filter(w => own.has(w)))], also = [...new Set(all.filter(w => !own.has(w)))].map(text => ({ after: own.size, text })); return { at: l.at ?? 0, text: l.quote!, ...(unsure.length && { unsure }), ...(also.length && { also }) }; });
/** What only one listener heard (review-words) is shown on its line. A line of which hardly a word is sure waits for the coach's tick, and a child whose name is unsure is a marked guess, also where the name stands in an earlier sentence. */
export function doubted(lines: readonly DraftLine[], parts: readonly WordsPart[], children: readonly Child[] = [], words = parts.map(p => p.text).join(' '), all = saidIn(words, parts)): DraftLine[] {
  if (!all.some(w => w.unsure || w.also.length)) return [...lines];
  return lines.map(l => {
    if (!l.quote || l.from === null) return l; const from = l.from, to = from + l.quote.length, said = all.filter(w => w.from >= from && w.from < to), child = children.find(c => c.id === l.student), own = new Set(child ? names(child).flatMap(bare).map(soundsLike) : []);
    const named = all.filter(w => w.from < to && own.has(soundsLike(w.word))), here = named.filter(w => w.from >= from), called = here.length ? here : named.slice(-1), name = called.length && called.every(w => w.unsure) ? called[0].word : null;
    const unsure = [...new Set([...(name && !here.length ? [name] : []), ...said.flatMap(w => w.also).filter(a => !l.quote!.includes(a)), ...said.filter(w => w.unsure).map(w => w.word)])]; if (!unsure.length) return l;
    return { ...l, unsure, ...(name && !l.guess && !l.safety && { guess: true, said: name }), ...(said.filter(w => w.unsure).length > said.length * 2 / 3 && { on: false }) };
  });
}
/** The words sorted, again too when the coach has changed them. `parts`: the words as they were heard. */
export async function sorted(ask: Omit<Ask, 'sounds' | 'typed' | 'heard'>, words: string, parts: readonly WordsPart[], services: Services): Promise<Pick<Prepared, 'lines' | 'offered'>> {
  const f = ask.facts, all = saidIn(words, parts), second = (from: number) => all.find(w => w.from >= from)?.part?.at ?? null;
  const unsure = (l: DraftLine[]) => doubted(l, parts, f.children, words, all), ctx: SortContext = { children: f.children, everyone: f.everyone, activities: f.activities, skills: f.skills, way: ask.way, second };
  // The phone's own rules first: they match the names with the class list, and stand ready when the service does not answer.
  ask.onStep?.(1); const own = sortWords(words, ctx); ask.onStep?.(2);
  if (!ask.stopped?.() && services.online() && words.length <= LIMITS.words) try {
    const answer = await inTime(services.sort({ academy: ask.academy, words, way: ask.way, children: f.children.slice(0, LIMITS.children).map(c => ({ id: c.id, names: names(c) })), others: [ask.coach, ...f.everyone.map(c => c.name)].filter(Boolean).slice(0, LIMITS.others), activities: f.activities.slice(0, LIMITS.activities), skills: f.skills.slice(0, LIMITS.skills) }), APP_WAITS_MS.sort /* for every length (6.4) */);
    const got = fromAnswer(answer, words, ctx); if (got.lines.length) return { lines: unsure(got.lines), offered: got.ideas.length ? got.ideas : null };
  } catch { /* off, full, slow or refused: the rules below */ }
  return { lines: unsure(own), offered: null };
}
