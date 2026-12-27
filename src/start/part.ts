// A part of the app that is fetched when it is needed (QA-DEF-1101). It is fetched once, kept for as long as the app is open, and asked for again after a failure.
// Pure: how a part is fetched is given. What a person sees meanwhile is Later.tsx; which parts there are is parts.ts.
export type Part<M = unknown> = { name: string; /** The part, when it is here. */ now: () => M | undefined; load: () => Promise<M>; /** Asks anew: a request that still waits is given up. */ renew: () => Promise<M>; /** How long the present request has waited. */ waited: () => number };

/** `onTheirWay` is asked right after the request went out, and gives back what gives it up (files.ts). */
export function part<M>(name: string, fetchIt: () => Promise<M>, onTheirWay: () => () => unknown = () => () => undefined): Part<M> {
  let here: M | undefined, going: Promise<M> | undefined, renewing = false, giveUp: () => unknown = () => {}, since = 0;
  const send = () => { const asked = fetchIt(); giveUp = onTheirWay(); return asked; };
  const run = (asked: Promise<M>) => {
    const mine: Promise<M> = asked.then(m => (here ??= m), error => { if (going === mine) going = undefined; throw error; });
    going = mine; since = Date.now(); return mine;
  };
  const load = () => going ?? run(send());
  const renew = () => {
    if (here !== undefined || !going || renewing) return load();
    going.catch(() => undefined); renewing = true;
    // It counts as the present request from the start: whoever asks meanwhile waits for it, and is not joined to the one that hangs. The loader forgets that one before the new one goes out.
    return run((async () => { try { await giveUp(); await new Promise(r => setTimeout(r, 0)); } finally { renewing = false; } return send(); })());
  };
  return { name, now: () => here, load, renew, waited: () => (going && here === undefined ? Date.now() - since : 0) };
}
/** The row goes on without a part that takes longer than this. It may still come. */
export const MOVE_ON_MS = 20_000;
/** Longer than any part takes on a line that works at all: only then is a request given up without a tap. */
export const HANGS_MS = 120_000;
/** Fetches parts one after the other, so that what the person is doing keeps the line. A part that does not come is asked for again when `again` says so, until all are here or `stop` is called. */
export function fetchAll(parts: readonly Part[], again: (go: () => void) => () => void, /** All of them are here. */ whole: () => void = () => {}, /** How a part is asked for after a failure. */ insist: (p: Part) => Promise<unknown> = p => p.renew()): () => void {
  let live = true, cancel: (() => void) | undefined, first = true;
  const go = async () => {
    cancel = undefined; let missing = false;
    for (const p of parts) {
      if (!live) return; if (p.now()) continue;
      const waits = p.waited(), ask = first || (waits && waits < HANGS_MS) ? p.load() : insist(p); let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([ask, new Promise((_, no) => { timer = setTimeout(no, MOVE_ON_MS); })]).catch(() => { missing = true; }); clearTimeout(timer);
    }
    first = false;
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
