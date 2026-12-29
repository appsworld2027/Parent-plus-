// "Prepare my review": only this sends anything away. Sound becomes words, words become lines. A review never depends on a service: without one the fixed rules sort on the phone (10-V6.6-CHANGES 4.3, 4.4, 4.7).
import { APP_WAITS_MS, LIMITS, type SortAnswer, type SortRequest, type WordsAnswer, type WordsPart } from '../../contracts/reviewAi';
import { childNamesOf } from '../../shared/childNames';
import { soundsLike } from '../../../supabase/functions/_shared/review/names';
import { turned } from '../../../supabase/functions/review-words/turned';
import type { DraftFacts } from './draft';
import { partsOf } from './sound';
import { fromAnswer, safetyOfText, saidHe, sortWords, type Child, type DraftLine, type Idea, type SortContext } from './sort';

export type Heard = { id: string; seconds: number; sound: Blob; fromFile: boolean; own?: string };
/** Both throw with `code` of src/contracts/reviewAi.ts, or without one when nothing answered. */
export type Services = { words: (academy: string, sound: Blob) => Promise<WordsAnswer>; sort: (request: SortRequest) => Promise<SortAnswer>; online: () => boolean };
export type Problem = 'offline' | 'empty' | 'busy' | 'long' | 'error';
export type Prepared = { words: string; lines: DraftLine[]; offered: Idea[] | null; /** The words as they were heard, for the second and the unsure words of each line. */ parts: WordsPart[]; /** A recording, or a part of one, gave no words: the coach is told. */ missed: boolean };
type Ask = { academy: string; sounds: readonly Heard[]; /** What was heard already, by sound: a second try asks only for the rest. */ heard?: Map<string, Promise<WordsAnswer>>; typed: string; /** The marks of `typed`, where some of it was heard before: also after a reload, when the answers in `heard` are gone. */ earlier?: readonly WordsPart[]; /** The coach left meanwhile: nothing more is sent. */ stopped?: () => boolean; way: 'said' | 'wrote'; facts: DraftFacts; coach: string; /** So many of the three steps are done: the words are there, the names stand beside the class list. */ onStep?: (done: 1 | 2) => void };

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
    if (words && !ask.earlier?.length) for (const [key, asked] of [...(ask.heard ?? [])].reverse()) if (!used.has(key)) { const was = await asked.catch(() => null); parts.unshift(...(was?.parts ?? []).filter(p => words.includes(p.text))); }
    words = [words, ...texts].filter(Boolean).join(' ').trim(); if (!words) return { problem: 'empty' };
  }
  if (ask.typed.trim() && ask.earlier?.length) parts = [...ask.earlier, ...parts]; // also when the coach goes on by writing
  if (!words) return { problem: 'empty' }; if (stopped()) return { problem: 'error' };
  return { words, parts, missed, ...(await sorted(ask, words, parts, services)) };
}
const WORD = /[\p{L}\p{M}\p{N}]+/gu, bare = (t: string) => t.normalize('NFC').match(WORD) ?? [];
type Said = { from: number; word: string; /** Null: the coach wrote it. */ part: WordsPart | null; unsure: boolean };
/** Each word that stands there now, beside the heard word it is. What the coach put before, behind or between is their own; from the end, because what was said last stands last. */
function saidIn(words: string, parts: readonly WordsPart[]): Said[] {
  const now = [...words.matchAll(WORD)].map((m): Said => ({ from: m.index, word: m[0].normalize('NFC'), part: null, unsure: false })), heard = parts.flatMap(part => { const doubt = new Set(part.unsure); return bare(part.text).map(word => ({ word, part, unsure: doubt.has(word) })); });
  const d = Array.from({ length: now.length + 1 }, () => new Uint16Array(heard.length + 1)); for (let i = 1; i <= now.length; i++) for (let j = 1; j <= heard.length; j++) d[i][j] = now[i - 1].word === heard[j - 1].word ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
  for (let i = now.length, j = heard.length; i && j;) if (now[i - 1].word === heard[j - 1].word) { const { part, unsure } = heard[--j]; Object.assign(now[--i], { part, unsure }); } else if (d[i][j - 1] >= d[i - 1][j]) j--; else i--;
  return now;
}
/** The marks of a draft that was kept: its lines have them, the recording's words are gone. `words`: what was heard as a whole; where no line stands for it the coach took a line away, and its marks with it, so none of that is sure. */
export function heardIn(lines: readonly DraftLine[], words = ''): WordsPart[] {
  const by = [...new Map(lines.flatMap(l => (l.quote && l.from !== null && !l.own ? [[l.from, l] as const] : [])))].sort(([a], [b]) => a - b), out: WordsPart[] = []; let end = 0;
  const gap = (to: number) => { const text = words.slice(end, to).trim(), unsure = bare(text); if (unsure.length > 1) out.push({ at: 0, text, unsure }); /* one word alone is an "and" that no line needed */ };
  for (const [from, l] of by) {
    const own = new Set(bare(l.quote!)), all = lines.filter(x => x.from === from && x.quote === l.quote), unsure = [...new Set(all.flatMap(x => x.unsure ?? []).filter(w => own.has(w)))], other = all.find(x => x.other)?.other;
    gap(from); out.push({ at: l.at ?? 0, text: l.quote!, ...(unsure.length && { unsure }), ...(other && { other }) }); end = Math.max(end, from + l.quote!.length);
  }
  gap(words.length); return out;
}
/** What the listeners heard differently (review-words) is shown on its line. The line waits for the coach's tick when hardly a word of it is sure, when one word of the child's name is unsure (then it is a marked guess, also behind "he"), when only one of the two heard a "not", and when one of them heard harm: then it is a harm line. */
export function doubted(lines: readonly DraftLine[], parts: readonly WordsPart[], children: readonly Child[] = [], words = parts.map(p => p.text).join(' '), all = saidIn(words, parts)): DraftLine[] {
  if (!all.some(w => w.unsure || w.part?.other)) return [...lines]; const runs = new Map<string, Said[][]>();
  /** Each place where a word of this child's name stands, with the words of the name side by side. */
  const calls = (id: string): Said[][] => {
    const had = runs.get(id); if (had) return had; const child = children.find(c => c.id === id), own = new Set(child ? names(child).flatMap(bare).map(soundsLike) : []), out: Said[][] = [];
    all.forEach((w, n) => { if (!own.has(soundsLike(w.word))) return; const last = out[out.length - 1]; if (last && last[last.length - 1] === all[n - 1]) last.push(w); else out.push([w]); }); runs.set(id, out); return out;
  };
  return lines.map(l => {
    if (!l.quote || l.from === null) return l; const from = l.from, to = from + l.quote.length, said = all.filter(w => w.from >= from && w.from < to), other = [...new Set(said.flatMap(w => w.part?.other ?? []))].join(' ');
    const before = l.student ? calls(l.student).filter(r => r[0].from < to) : [], here = before.filter(r => r[0].from >= from), called = here.length ? here : before.slice(-1), he = !here.length && l.said && saidHe(l) ? said.filter(w => w.unsure && w.word.toLowerCase() === l.said!.toLowerCase()) : [];
    const doubt = [...called.filter(r => r.some(w => w.unsure)), ...(he.length ? [he] : [])][0], name = doubt?.map(w => w.word).join(' ');
    const unsure = [...new Set([...(doubt && !here.length ? doubt.map(w => w.word) : []), ...said.filter(w => w.unsure).map(w => w.word)])]; if (!unsure.length && !other) return l;
    // Harm is asked about the whole sentence as each of the two heard it.
    const safety = l.safety ?? (other ? safetyOfText(other) : null), turns = said.some(w => w.part?.other && turned(w.part.text, w.part.unsure ?? [], w.part.other)), wait = !!doubt || !!safety || turns || said.filter(w => w.unsure).length > said.length * 2 / 3;
    return { ...l, ...(unsure.length && { unsure }), ...(other && { other }), safety, ...(safety && !l.safety && { skills: [] }), ...(name && !l.guess && { guess: true, said: name }), ...(wait && { on: false }) };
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
