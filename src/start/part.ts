// A part of the app that is fetched when it is needed (QA-DEF-1101). It is fetched once, kept for as long as the app is open, and asked for again after a failure.
// Pure: how a part is fetched is given. What a person sees meanwhile is Later.tsx; which parts there are is parts.ts.
export type Part<M = unknown> = { name: string; /** The part, when it is here. */ now: () => M | undefined; load: () => Promise<M> };

export function part<M>(name: string, fetchIt: () => Promise<M>): Part<M> {
  let here: M | undefined, going: Promise<M> | undefined;
  return { name, now: () => here, load: () => (going ??= fetchIt().then(m => (here = m), error => { going = undefined; throw error; })) };
}
/** Fetches parts one after the other, so that what the person is doing keeps the line. A part that does not come is asked for again when `again` says so, until all are here or `stop` is called. */
export function fetchAll(parts: readonly Part[], again: (go: () => void) => () => void, /** All of them are here. */ whole: () => void = () => {}): () => void {
  let live = true, cancel: (() => void) | undefined;
  const go = async () => {
    cancel = undefined; let missing = false;
    for (const p of parts) { if (!live) return; if (!p.now()) await p.load().catch(() => { missing = true; }); }
    if (live) { if (missing) cancel = again(() => { void go(); }); else whole(); }
  };
  void go();
  return () => { live = false; cancel?.(); };
}
/** After a failure: is another version published than the one that is open? Its files have other names, so the old ones are gone and only opening the app again helps. Never throws. */
export async function replacedBy(mine: string | null | undefined, page: () => Promise<string>): Promise<boolean> {
  if (!mine) return false;
  try { const now = await page(); return /\/_expo\/static\/js\/web\//.test(now) && !now.includes(mine); } catch { return false; }
}
