// The coach taps, and something is read before it is done. If they close the sheet, go back or leave meanwhile, they have changed their mind: ask `still()` before
// anything others would see, and before the microphone, a photo or signing out. The coach's own notes and marks go on being saved: they tapped Save.
import { useCallback, useLayoutEffect, useRef } from 'react';

/** `shown`: what has to stay the same, such as the open sheet or the step. Take one at the tap: `const here = still(); await read(); if (!here()) return;`. Opened again is another time. */
export function useStill(shown: unknown = true): () => () => boolean {
  const time = useRef(0);
  useLayoutEffect(() => () => { time.current++; }, [shown]);
  return useCallback(() => { const mine = time.current; return () => mine === time.current; }, []);
}
let questions = 0;
/** The shell puts "Leave without saving?" over a screen. */
export const questionAsked = () => { questions++; };
/** As useStill, and no longer true once that question is shown: for a screen with unsaved words that also publishes, bills or tells somebody (QA-DEF-14951). After "Keep editing" it is pressed again. */
export function useStillUnasked(shown: unknown = true): () => () => boolean {
  const still = useStill(shown); return useCallback(() => { const here = still(), then = questions; return () => here() && then === questions; }, [still]);
}
/** For a service called without a screen. */
export const always = () => true;
/** What a service throws when it stopped for that reason: nothing went, and there is nothing to say. */
export class Left extends Error { constructor() { super('left'); } }
