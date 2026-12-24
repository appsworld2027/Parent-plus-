// Welcome backs put off since the app was opened, each for one coach in one academy. Forgotten when the app closes.
export function createPutOff() {
  const kept = new Set<string>(), key = (user: string, academy: string) => `${user}|${academy}`;
  return { add: (user: string, academy: string) => { kept.add(key(user, academy)); }, has: (user: string, academy: string) => kept.has(key(user, academy)) };
}
/** How long one visit lasts: a choice and Back finds the same Today; after that Today is worked out afresh. */
export const VISIT_MS = 30 * 60_000;
/** The visit before this one, for each coach in one academy, because opening another screen closes Today. In memory only. */
export function createVisits() {
  const kept = new Map<string, { at: string | null; since: number }>(), key = (user: string, academy: string) => `${user}|${academy}`;
  return {
    keep: (user: string, academy: string, at: string | null, now: number) => { kept.set(key(user, academy), { at, since: now }); },
    /** null: not known, or too long ago. A clock set back counts as too long ago. */
    find: (user: string, academy: string, now: number): { at: string | null } | null => { const v = kept.get(key(user, academy)); return v && now >= v.since && now - v.since < VISIT_MS ? { at: v.at } : null; },
  };
}
