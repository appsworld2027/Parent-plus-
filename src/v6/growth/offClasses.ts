// Classes to come that the owner cancelled, or that stand at another time or on again since, for the coach who has them (QA-DEF-14016). Once read, the bell stays quiet about them; the line stays until the class would have begun.
export type OffClass = { id: string; name: string; at: string; /** It takes place, at this time: moved, or put back on. Else it is cancelled. */ on?: true };
type Store = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<unknown> };
const KEY = 'parentplus.off-classes.v1', idOf = (c: OffClass) => `${c.id}|${Date.parse(c.at)}${c.on ? '|on' : ''}`;
/** Kept on this phone: ids of classes and of the coach, no name. */
export function createOffRead(store: Store) {
  let now: { user: string; ids: string[] } | null = null;
  const get = async (user: string) => { let kept = now; if (!kept) try { kept = JSON.parse((await store.getItem(KEY)) ?? 'null'); } catch { /* not known */ } return kept?.user === user && Array.isArray(kept.ids) ? kept.ids : []; };
  return {
    fresh: async (user: string, all: OffClass[]): Promise<number> => { if (!all.length) return 0; const ids = await get(user); return all.filter(c => !ids.includes(idOf(c))).length; },
    /** Only what is listed now is kept, so a class put back on and cancelled again is news once more. */
    read(user: string, all: OffClass[]): void { now = { user, ids: all.map(idOf) }; void store.setItem(KEY, JSON.stringify(now)).catch(() => undefined); },
  };
}
