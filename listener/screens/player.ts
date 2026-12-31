// One player for the lines of the summary and the words of the transcript. A line asks only whether it is the one that plays, so a tick of the clock draws one line and not the page.
import { useSyncExternalStore } from 'react';
import type { Recorder } from '../core/types.ts';

export type Playing = { key: string | null; at: number; playing: boolean; failed: boolean };
export type Player = { get(): Playing; on(f: () => void): () => void; play(key: string, from: number, to?: number): void; pause(): void; close(): void };
export function playerOf(recorder: Recorder, classId: string): Player {
  let now: Playing = { key: null, at: 0, playing: false, failed: false }, turn = 0; const all = new Set<() => void>(), set = (p: Partial<Playing>) => { now = { ...now, ...p }; for (const f of all) f(); };
  const off = recorder.onPlay((at, playing) => { if (at !== now.at || playing !== now.playing) set({ at, playing }); });
  return {
    get: () => now, on: f => { all.add(f); return () => { all.delete(f); }; },
    play(key, from, to) { const mine = ++turn; set({ key, at: from, playing: true, failed: false }); recorder.play(classId, from, to).catch(() => { if (mine === turn) set({ playing: false, failed: true }); }); },
    pause() { turn++; set({ playing: false }); recorder.pause().catch(() => undefined); },
    close() { off(); if (now.playing) recorder.pause().catch(() => undefined); all.clear(); },
  };
}
export const usePlayer = <T,>(p: Player, pick: (now: Playing) => T): T => useSyncExternalStore(p.on, () => pick(p.get()), () => pick(p.get()));
