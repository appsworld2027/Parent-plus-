/** One answer per key: an answer that did not come (undefined) gives the last one that did. */
export function lastKnown<T>() { const known = new Map<string, T>(); return (key: string, now: T | undefined): T | undefined => { if (now !== undefined) known.set(key, now); return known.get(key); }; }
// Does anybody else work in this academy? Asked for its owner only; the last answer is kept, so a screen that does not ask, or a read that fails, does not make the app forget it.
export function staffQuestion(members: (academy: string) => Promise<readonly { role: string }[] | null>) {
  const known = new Map<string, boolean>();
  return async (academy: string, ask: boolean): Promise<boolean | undefined> => { const all = ask ? await members(academy) : null; if (all) known.set(academy, all.some(m => m.role !== 'owner')); return known.get(academy); };
}
