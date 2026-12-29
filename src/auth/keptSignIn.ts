// The sign-in that outlives the page (founder, 29 Dec 2026), in the browser's local storage: where it lies, how it leaves, and what is asked of it at every opening.
// One entry, written and removed in one go. In pieces with names of their own, as on a phone (storage.ts), two tabs that renewed together left pieces that no sign-out knew (review of #978, B2).
import { claims } from './claims';
import { RESET_DUE_KEY } from './sessionPolicy';
import { readPieces, type StorageDriver } from './storage';

type Area = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;
type Places = { readonly kept: Area; readonly tab: Area };
type Entry = { value: string; at: number };
/** PROVISIONAL (S5-D3): a sign-in nobody used for this long is asked for again, for a phone that was lent, sold or put away. Every use, once an hour, starts the time anew. */
export const UNUSED_DAYS = 30;
/** Which sign-ins were ended on this phone: only the random numbers the login service gave them, no key, address or name. Another tab may be just renewing one of them; it stays ended, whoever writes it. */
export const ENDED_KEY = 'parentplus.signed-out.v1';
/** What src/v6/week keeps in the same place and has to come along (kept.ts, setupRecord.ts). */
const BESIDE = ['pp.v6.week.v1', 'pp.v6.setups.v1'];

function entry(raw: string | null): Entry | null {
  try { const e = JSON.parse(raw ?? 'null'); return e?.version === 2 && typeof e.value === 'string' && Number.isFinite(e.at) ? { value: e.value, at: e.at } : null; } catch { return null; }
}
const about = (value: string) => { try { return claims(JSON.parse(value) ?? {}); } catch { return null; } };
const ended = (kept: Area): string[] => { try { const all = JSON.parse(kept.getItem(ENDED_KEY) ?? '[]'); return Array.isArray(all) ? all : []; } catch { return []; } };
const isEnded = (kept: Area, value: string) => { const id = about(value)?.session_id; return typeof id === 'string' && ended(kept).includes(id); };

/** Everything here happens at once, with no waiting in between, so a page can be closed at any moment. */
export function keptPlace(o: Places) {
  const remove = (key: string) => { try { o.kept.removeItem(key); } finally { o.tab.removeItem(key); } };
  const get = (key: string): string | null => {
    const e = entry(o.kept.getItem(key)) ?? entry(o.tab.getItem(key)); if (!e) return null;
    if (isEnded(o.kept, e.value)) { remove(key); return null; }
    return e.value;
  };
  const set = (key: string, value: string, at = Date.now()) => {
    if (isEnded(o.kept, value)) return;
    const raw = JSON.stringify({ version: 2, at, value });
    try { o.kept.setItem(key, raw); } catch { o.kept.removeItem(key); o.tab.setItem(key, raw); return; } // no room: it lives as long as the tab, and nobody is kept out
    o.tab.removeItem(key);
  };
  return { get, set, remove,
    /** Ends the sign-in on this phone, and hands it over once so that the server can be told. */
    end(key: string): string | null {
      let value: string | null = null; try { value = get(key); } finally { remove(key); }
      const id = value && about(value)?.session_id;
      if (typeof id === 'string') try { o.kept.setItem(ENDED_KEY, JSON.stringify([...ended(o.kept), id].slice(-20))); } catch { /* It is gone; only a tab renewing it this second could bring it back, and that one asks the server ('ended'). */ }
      return value;
    } };
}
export function keptDriver(o: Places): StorageDriver { const p = keptPlace(o); return { getItem: async k => p.get(k), setItem: async (k, v) => p.set(k, v), removeItem: async k => p.remove(k) }; }

/** When it was last renewed. The login service wrote its own time into the key; this phone's clock counts only while it is not ahead of now. Null: neither can be believed. */
function lastUse({ value, at }: Entry, now: number): number | null {
  const iat = about(value)?.iat, times = [at, typeof iat === 'number' ? iat * 1000 : NaN].filter(t => t <= now + 300_000);
  return times.length ? Math.max(...times) : null;
}
/** Once at every opening, before the sign-in library reads anything. */
export function settleSignIn(o: Places & { key: string; now?: number }): void {
  try {
    const { kept, tab, key, now = Date.now() } = o, place = keptPlace(o);
    for (const k of BESIDE) { const v = tab.getItem(k); if (v === null) continue; try { if (kept.getItem(k) === null) kept.setItem(k, v); } catch { /* no room */ } tab.removeItem(k); }
    for (const k of [RESET_DUE_KEY, key]) {
      place.get(k); // one that was ended goes
      const whole = entry(kept.getItem(k)), e = whole ?? readPieces(kept, k) ?? entry(tab.getItem(k)) ?? readPieces(tab, k); // the one of the tab never takes the place of the one this browser has
      const used = e && k === key ? lastUse(e, now) : null, stays = !!e && (used === null || now - used <= UNUSED_DAYS * 86_400_000);
      // Until 29 Dec 2026 it lay in pieces, in production in the tab. None of them may stay where no sign-out looks. What cannot be read goes too, or it would keep the coach out for ever.
      // One that is in order is not touched: another tab may be reading or renewing it.
      for (const a of [kept, tab]) Array.from({ length: a.length }, (_, i) => a.key(i)).forEach(x => { if (x?.startsWith(`${k}.`) || (x === k && !(a === kept && whole && stays))) a.removeItem(x); });
      if (stays && !whole) place.set(k, e.value, e.at);
    }
  } catch { /* a browser that blocks its storage keeps nothing */ }
}
