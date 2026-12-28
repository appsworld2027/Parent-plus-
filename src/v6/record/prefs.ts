// How a coach likes to record, on this phone: what Record starts with, and whether the browser writes along (OPEN-6: off). Settings and the sheets read and change the same choice. No name, no sound and no words in it.
import { useSyncExternalStore } from 'react';

export type StartsWith = '' | 'audio' | 'video' | 'photo';
/** `scope`: "Start this way next time" counts for the Record button only, or for every way in. `words`: write down my words as I talk. */
export type RecordPrefs = { mode: StartsWith; scope: 'button' | 'all'; words: boolean };
export const PREFS_KEY = 'parentplus.record-prefs.v1';
const NONE: RecordPrefs = { mode: '', scope: 'button', words: false }, listeners = new Set<() => void>();
let held: { owner: string; prefs: RecordPrefs } | null = null;
const read = (owner: string): RecordPrefs => {
  if (!owner) return NONE; if (held?.owner === owner) return held.prefs; let prefs = NONE;
  try { const x = JSON.parse(globalThis.localStorage?.getItem(PREFS_KEY) ?? 'null') as (Partial<RecordPrefs> & { owner?: string }) | null; if (x?.owner === owner) prefs = { mode: (['audio', 'video', 'photo'] as const).find(m => m === x.mode) ?? '', scope: x.scope === 'all' ? 'all' : 'button', words: x.words === true }; } catch { /* a blocked or damaged store: the usual way */ }
  held = { owner, prefs }; return prefs;
};
/** One coach's choice stands on a phone: another coach starts with the usual way, and never with somebody else's yes to the speech service. */
export const recordPrefs = read;
export function setRecordPrefs(owner: string, change: Partial<RecordPrefs>) {
  if (!owner) return; const prefs = { ...read(owner), ...change }; held = { owner, prefs }; try { globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify({ owner, ...prefs })); } catch { /* it counts until the app closes */ }
  listeners.forEach(l => l());
}
export const useRecordPrefs = (owner: string): RecordPrefs => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => read(owner), () => NONE);

type Speech = { onstart: (() => void) | null; onerror: ((e: { error?: string }) => void) | null; start(): void; abort(): void };
const speech = () => { const w = globalThis as { SpeechRecognition?: new () => Speech; webkitSpeechRecognition?: new () => Speech }; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null; };
/** The browser can write along. Where it cannot, nothing about it is shown (V6-GAP-28). */
export const canWriteAlong = () => !!speech();
/** Asked once, when the coach switches it on: the browser then asks for the microphone. It hears nothing: it is stopped as soon as it begins. False: refused, or not there after all. */
export const tryWriteAlong = () => new Promise<boolean>(answer => {
  const S = speech(); if (!S) return answer(false);
  try { const s = new S(); s.onstart = () => { answer(true); s.abort(); }; s.onerror = e => answer(e.error !== 'not-allowed' && e.error !== 'service-not-allowed'); s.start(); } catch { answer(false); }
});
