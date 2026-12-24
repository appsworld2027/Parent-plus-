// Welcome backs put off, each for one coach in one academy and for one day: on a phone the app may stay open for weeks, and the coach was told it would ask again (QA-DEF-13350).
// Forgotten when the app closes, so the next opening asks again too.
export function createPutOff() {
  const kept = new Set<string>(), key = (user: string, academy: string, day: string) => `${user}|${academy}|${day}`;
  return { add: (user: string, academy: string, day: string) => { kept.add(key(user, academy, day)); }, has: (user: string, academy: string, day: string) => kept.has(key(user, academy, day)) };
}
/** The app's own: Today fills it, and Notifications shows what was put off (V6-STG-12). */
export const putOff = createPutOff();
/** Those of a coach who had no class to come: what waits is their week, not a plan (QA-DEF-14420). */
export const putOffBare = createPutOff();
/** Welcome backs of this day the coach went on from (visit.ts). */
export const movedOn = createPutOff();
