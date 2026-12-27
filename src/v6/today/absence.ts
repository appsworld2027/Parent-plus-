// The last time this coach was away for a week or longer, from the visit before to the return. The classes that stood in the timetable in between are not counted as taught, also after the welcome back is over (QA-DEF-13619).
// The profile only holds the last visit, so this phone remembers it: two times and whose they are, one at a time. On another phone the timetable is taken at its word, as before.
export type Absence = { from: string; until: string };
type Store = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<unknown> };
type Kept = Absence & { user: string; academy: string };
const KEY = 'parentplus.absence.v1', isTime = (x: unknown): x is string => typeof x === 'string' && x.length <= 32 && Number.isFinite(Date.parse(x));

export function createAbsence(store: Store) {
  let now: Kept | null = null; // known at once, before the phone has written it down
  const parse = (text: string | null): Kept | null => { try { const x = JSON.parse(text ?? 'null') as Kept | null; return x && isTime(x.from) && isTime(x.until) ? x : null; } catch { return null; } };
  return {
    note(user: string, academy: string, from: string, until: Date): void { now = { user, academy, from, until: until.toISOString() }; void store.setItem(KEY, JSON.stringify(now)).catch(() => undefined); },
    /** Never fails: what cannot be read is not known. */
    async read(user: string, academy: string): Promise<Absence | null> { const x = now ?? parse(await store.getItem(KEY).catch(() => null)); return x && x.user === user && x.academy === academy ? { from: x.from, until: x.until } : null; },
  };
}
