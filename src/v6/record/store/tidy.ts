// While a coach is signed in: what another coach left goes, and what ran out goes, when the app opens, when the coach comes back to it, and at the very minute it runs out while the app stays open (V6-GAP-30).
import type { phoneStore } from './store';

const HOUR = 3_600_000, REST = 1_500;
/** Nothing waits for it: it begins when the first screen is there. Answers how to stop it. */
export function startTidy(store: Pick<ReturnType<typeof phoneStore>, 'arrive' | 'only' | 'sweep'>, owner: string): () => void {
  store.arrive(owner);
  let live = true, timer: ReturnType<typeof setTimeout> | undefined, alone: Promise<unknown> | null = null;
  const page = typeof document === 'undefined' ? null : document;
  const look = async () => {
    clearTimeout(timer); await (alone ??= store.only(owner).catch(() => { alone = null; /* tried again with the next look */ })); if (!live) return;
    const next = await store.sweep(); if (!live) return;
    clearTimeout(timer); timer = setTimeout(() => void look(), Math.min(HOUR, Math.max(1_000, (next ?? Infinity) - Date.now())));
  };
  // A phone in a pocket stops the timer, so coming back looks at once.
  const back = () => { if (!page?.hidden) void look(); };
  timer = setTimeout(() => void look(), REST);
  page?.addEventListener('visibilitychange', back);
  return () => { live = false; clearTimeout(timer); page?.removeEventListener('visibilitychange', back); };
}
