// What the signed-in coach's screens read a moment ago, so they stay readable without a connection (QA-DEF-13390). In memory only: nothing here is
// written to the device, and signing out empties it. Only for what a screen shows: a save, a message or a payment never relies on it.
type Kept = { value: unknown };
const LOST = /failed to fetch|network ?request failed|network ?error|load failed|fetch failed|timed? ?out/i;
/** The request got no answer. An answer of the server, also a refusal or a fault of its own, is not a lost connection. */
export function lostConnection(e: unknown): boolean {
  const { name, message } = (e ?? {}) as { name?: unknown; message?: unknown };
  return name === 'AbortError' || LOST.test(String(message ?? ''));
}
export function createSeen({ online }: { online: () => boolean }) {
  const kept = new Map<string, Kept>(), forgetting = new Set<() => void>(), listeners = new Set<() => void>();
  let turn = 0, stale = false;
  const say = (now: boolean) => { if (stale !== now) { stale = now; listeners.forEach(l => l()); } };
  return {
    /** The answer of `load`; without a connection what was read before under `key`, if anything was. */
    async read<T>(key: string, load: () => Promise<T>): Promise<T> {
      const mine = turn, old = () => (mine === turn ? kept.get(key) as { value: T } | undefined : undefined), before = old();
      if (before && !online()) { say(true); return before.value; }
      try {
        const value = await load();
        if (mine === turn) { kept.set(key, { value }); say(false); } // an answer that arrives after sign-out is not kept
        return value;
      } catch (e) {
        const last = old();
        if (!last || !(lostConnection(e) || !online())) throw e;
        say(true); return last.value;
      }
    },
    /** This was changed just now: what was read before is no longer true. */
    drop: (key: string) => { kept.delete(key); },
    /** Something on this screen is from before the connection was lost. */
    stale: () => stale,
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
    /** Another screen, or the connection is back: whatever is read next says it again. */
    reached: () => say(false),
    /** Signed out, or another coach. Other memories of the same kind empty themselves with `onForget`. */
    forget: () => { turn++; kept.clear(); say(false); forgetting.forEach(f => f()); },
    onForget: (f: () => void) => { forgetting.add(f); return () => { forgetting.delete(f); }; },
  };
}
