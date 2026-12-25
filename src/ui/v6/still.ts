// The coach taps, and something is read before it is done. If they close the sheet, go back or leave meanwhile, they have changed their mind: ask `still()` before
// anything others would see, and before the microphone, a photo or signing out. The coach's own notes and marks go on being saved: they tapped Save.
import { useCallback, useLayoutEffect, useRef } from 'react';

/** `shown`: what has to stay the same, such as the open sheet or the step. Take one at the tap: `const here = still(); await read(); if (!here()) return;`. Opened again is another time. */
export function useStill(shown: unknown = true): () => () => boolean {
  const time = useRef(0);
  useLayoutEffect(() => () => { time.current++; }, [shown]);
  return useCallback(() => { const mine = time.current; return () => mine === time.current; }, []);
}
/** For a service called without a screen. */
export const always = () => true;
/** What a service throws when it stopped for that reason: nothing went, and there is nothing to say. */
export class Left extends Error { constructor() { super('left'); } }
