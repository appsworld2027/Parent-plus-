// Marks on the words of one engine: doubtful, different from the text it is held against, and the word that sounds now.
import { mark } from '../../admin/voice-lab/doubt/doubts.ts';
import { differences } from '../../admin/voice-lab/hear/score.ts';
import type { Transcript as Heard } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { EngineId, Transcript, Word } from '../core/types';

export const wordsIn = (t: Transcript): Word[] => t.utterances.flatMap(u => u.words);
export const textOf = (t: Transcript): string => wordsIn(t).map(w => w.text).join(' ');
/** The seconds and words of one engine as the lab's `mark` takes them. No score goes along: the word already says whether its own engine was sure. */
const forLab = (t: Transcript): Heard => ({ engine: t.engine, text: textOf(t), pieces: [], words: wordsIn(t).map(w => ({ text: w.text, from: w.from, to: w.to, timed: 'estimated', score: null })), ms: t.ms, firstMs: null, lagMs: null });
/** One pair takes long on a phone, so each is worked out once. */
const pairs = new WeakMap<Transcript, WeakMap<Transcript, boolean[]>>(), near = new WeakMap<Transcript, { names: string; flags: boolean[] }>();
function differs(t: Transcript, other: Transcript): boolean[] {
  let mine = pairs.get(t); if (!mine) pairs.set(t, (mine = new WeakMap())); let flags = mine.get(other);
  if (!flags) mine.set(other, (flags = mark(forLab(t), [forLab(other)], null, [], 3, false).map(m => m.reasons.includes('HEARD_DIFFERENTLY')))); return flags;
}
function nearName(t: Transcript, names: readonly string[]): boolean[] {
  const key = names.join('\n'), known = near.get(t); if (known?.names === key) return known.flags;
  const flags = mark(forLab(t), [], null, names, 3, false).map(m => m.reasons.includes('NEAR_NAME')); near.set(t, { names: key, flags }); return flags;
}
/** Doubtful: its own engine was not sure, it is close to a listed name without being it, or more than half of the other engines heard it differently. */
export function doubts(all: readonly Transcript[], names: readonly string[] = []): Map<EngineId, boolean[]> {
  return new Map(all.map(t => { const others = all.filter(o => o !== t).map(o => differs(t, o)), close = nearName(t, names); return [t.engine, wordsIn(t).map((w, n) => w.doubtful || close[n] || others.filter(o => o[n]).length > others.length / 2)]; }));
}
/** The same work beforehand, one pair at a time, so that the screen can move in between. */
export async function warm(all: readonly Transcript[], names: readonly string[] = []): Promise<void> {
  const rest = () => new Promise<void>(ok => { setTimeout(ok, 0); });
  for (const t of all) { nearName(t, names); await rest(); for (const o of all) if (o !== t && !pairs.get(t)?.has(o)) { differs(t, o); await rest(); } }
}

export type Shown = { text: string; from: number; to: number; doubtful: boolean; different: boolean };
/** `against` null: nothing to hold it against, so nothing is different. */
export function shown(t: Transcript, doubtful: readonly boolean[], against: string | null): Shown[] {
  const words = wordsIn(t), bits = against === null ? [] : differences(textOf(t), against).left; let at = 0;
  return words.map((w, i) => {
    // The lab cuts at spaces and passes over what holds no letter; so do we, to stay on the same word.
    const parts = w.text.normalize('NFC').split(/\s+/).filter(p => /[\p{L}\p{M}\p{N}]/u.test(p)).length, own = bits.slice(at, at + parts); at += parts;
    return { text: w.text, from: w.from, to: w.to, doubtful: !!doubtful[i], different: own.some(b => !b.same) };
  });
}
/** The last word that has begun, for at most a second after its end; -1: none. */
export function currentWord(words: readonly Shown[], at: number): number { let now = -1; words.forEach((w, i) => { if (w.from <= at) now = i; }); return now >= 0 && at < words[now].to + 1 ? now : -1; }
