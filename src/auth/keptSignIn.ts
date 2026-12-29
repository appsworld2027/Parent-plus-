// A sign-in that outlives the page (founder, 29 Dec 2026) is looked at once at every opening, before the sign-in library reads it. All in one go, so nothing can come between.
import { RESET_DUE_KEY } from './sessionPolicy';
import { signInWritten } from './storage';

type Area = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;
/** PROVISIONAL (S5-D3): a sign-in nobody used for this long is asked for again, for a phone that was lent, sold or put away. Every use, once an hour, starts the time anew. */
export const UNUSED_DAYS = 30;
/** What lies beside the sign-in and has to come along: the reset note, and what src/v6/week keeps in the same place (kept.ts, setupRecord.ts). */
const BESIDE = [RESET_DUE_KEY, 'pp.v6.week.v1', 'pp.v6.setups.v1'];

/** An entry and its pieces (storage.ts); never the e-mail proofs, whose names go on with "-". */
const parts = (a: Area, key: string) => Array.from({ length: a.length }, (_, i) => a.key(i)).filter((k): k is string => k === key || !!k?.startsWith(`${key}.`));
const drop = (a: Area, key: string) => parts(a, key).forEach(k => a.removeItem(k));
/** Until 29 Dec 2026 production kept it in one tab. It must not stay there, where a sign-out does not look; and it never takes the place of the one this browser has. */
function bring(tab: Area, kept: Area, key: string) {
  const all = parts(tab, key); if (!all.length) return;
  try { if (kept.getItem(key) === null) all.sort((a, b) => b.length - a.length).forEach(k => kept.setItem(k, tab.getItem(k)!)); /* the entry itself last */ } catch { drop(kept, key); }
  drop(tab, key);
}
export function settleSignIn(o: { kept: Area; tab: Area; key: string; now?: number }): void {
  try {
    const { kept, tab, key, now = Date.now() } = o;
    for (const k of [...BESIDE, key]) bring(tab, kept, k);
    // Asked twice: another tab may be just renewing it. What still cannot be read would keep the coach out for ever, now that closing the page does not clear it.
    const written = signInWritten(kept, key) ?? signInWritten(kept, key);
    if (kept.getItem(key) !== null && (written === null || now - written > UNUSED_DAYS * 86_400_000)) drop(kept, key);
  } catch { /* a browser that blocks its storage keeps nothing */ }
}
