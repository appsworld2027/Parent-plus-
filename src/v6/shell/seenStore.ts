// What the signed-in coach's screens read a moment ago, so they stay readable without a connection (QA-DEF-13390). In memory only: nothing here is
// written to the device, and signing out empties it. Only for what a screen shows: a save, a message or a payment never relies on it.
type Kept = { value: unknown; /** Something it says was changed since: only without a connection is it still shown. */ outdated?: true };
const LOST = /failed to fetch|network ?request failed|network ?error|load failed|fetch failed|timed? ?out/i;
/** The request got no answer. An answer of the server, also a refusal or a fault of its own, is not a lost connection. */
export function lostConnection(e: unknown): boolean {
  const { name, message, code } = (e ?? {}) as { name?: unknown; message?: unknown; code?: unknown };
  if (name === 'AbortError') return true;
  return !(typeof code === 'string' && code) && LOST.test(String(message ?? ''));
}
export function createSeen({ online }: { online: () => boolean }) {
  const kept = new Map<string, Kept>(), forgetting = new Set<() => void>(), listeners = new Set<() => void>(), old = new Set<string>(), drops = new Map<string, number>(), sweeps = new Map<string, number>();
  let turn = 0;
  /** Notes which keys are shown from before, and tells the screens when that starts or ends. */
  const note = (change: () => void) => { const was = old.size > 0; change(); if (was !== old.size > 0) listeners.forEach(l => l()); };
  const stamp = (key: string) => `${turn} ${drops.get(key) ?? 0} ${[...sweeps].reduce((n, [start, times]) => n + (key.startsWith(start) ? times : 0), 0)}`;
  return {
    /** The answer of `load`; without a connection what was read before under `key`, if anything was. `atOnce`: nothing was, so the failure is said straight away and not after the request has given up (6 to 10 seconds);
     *  only for a screen that reads again when the connection returns (QA-DEF-14006). */
    async read<T>(key: string, load: () => Promise<T>, { atOnce = false } = {}): Promise<T> {
      const mine = stamp(key), last = () => (mine === stamp(key) ? kept.get(key) as { value: T } | undefined : undefined), before = last();
      if (before && !online()) { note(() => old.add(key)); return before.value; }
      if (atOnce && !online()) throw new TypeError('Failed to fetch');
      try {
        const value = await load();
        if (mine === stamp(key)) { kept.set(key, { value }); note(() => old.delete(key)); } // an answer that arrives after sign-out, or after a change, is not kept
        return value;
      } catch (e) {
        const then = last();
        if (!then || !(lostConnection(e) || !online())) throw e;
        note(() => old.add(key)); return then.value;
      }
    },
    /** What was read before under `key`, at once, while the screen reads it again behind it. Nothing after a change, or once signed out. `outdated`: also what was changed since, for a part that the change does not touch. */
    peek: <T,>(key: string, { outdated = false } = {}): T | undefined => { const k = kept.get(key); return k && (outdated || !k.outdated) ? k.value as T : undefined; },
    /** Something of it is being changed now: no screen begins with it until it is read again. Without a connection it is still what was there before. */
    outdate: (start: string) => { sweeps.set(start, (sweeps.get(start) ?? 0) + 1); [...kept].filter(([k]) => k.startsWith(start)).forEach(([k, v]) => kept.set(k, { ...v, outdated: true })); },
    /** This was changed just now: what was read before is no longer true. */
    drop: (key: string) => { drops.set(key, (drops.get(key) ?? 0) + 1); kept.delete(key); note(() => old.delete(key)); },
    /** The same for every key that begins with `start`. */
    dropAll: (start: string) => { sweeps.set(start, (sweeps.get(start) ?? 0) + 1); [...kept.keys()].filter(k => k.startsWith(start)).forEach(k => kept.delete(k)); note(() => [...old].filter(k => k.startsWith(start)).forEach(k => old.delete(k))); },
    /** Something is known to be different now: what is kept stays, changed by `f`, until it is read again. */
    change: <T,>(start: string, f: (value: T) => T) => { sweeps.set(start, (sweeps.get(start) ?? 0) + 1); [...kept].filter(([k]) => k.startsWith(start)).forEach(([k, v]) => kept.set(k, { ...v, value: f(v.value as T) })); },
    /** A late part of the answer that is kept: put into it where it belongs. A read under way is newer and is still kept when it comes. */
    fill: <T,>(key: string, f: (value: T) => T) => { const was = kept.get(key); if (was) kept.set(key, { ...was, value: f(was.value as T) }); },
    /** For a screen that keeps its last answer itself: a read failed and that answer is still shown, or it was read again. */
    missed: (key: string) => note(() => old.add(key)),
    got: (key: string) => note(() => old.delete(key)),
    /** Something on this screen is from before the connection was lost. */
    stale: () => old.size > 0,
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
    /** Another screen, or the connection is back: whatever is read next says it again. */
    reached: () => note(() => old.clear()),
    /** Signed out, or another coach. Other memories of the same kind empty themselves with `onForget`. */
    forget: () => { turn++; kept.clear(); drops.clear(); sweeps.clear(); note(() => old.clear()); forgetting.forEach(f => f()); },
    onForget: (f: () => void) => { forgetting.add(f); return () => { forgetting.delete(f); }; },
  };
}
