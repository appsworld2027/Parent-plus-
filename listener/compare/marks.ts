// Marks on the words of one engine: doubtful, different from the text it is held against, and the word that sounds now.
import { differences } from '../../admin/voice-lab/hear/score.ts';
import type { EngineId, Transcript, Word } from '../core/types';

export const wordsIn = (t: Transcript): Word[] => t.utterances.flatMap(u => u.words);
export const textOf = (t: Transcript): string => wordsIn(t).map(w => w.text).join(' ');
/** Doubtful: its own engine was not sure, or more than half of the other engines heard it differently.
 *  Not the lab's doubts.ts: that brings the server's code for the cloud services into the app. */
export function doubts(all: readonly Transcript[]): Map<EngineId, boolean[]> {
  return new Map(all.map(t => {
    const others = all.filter(o => o !== t).map(o => shown(t, [], textOf(o)));
    return [t.engine, wordsIn(t).map((w, n) => w.doubtful || others.filter(o => o[n].different).length > others.length / 2)];
  }));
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
