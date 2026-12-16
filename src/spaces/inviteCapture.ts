import { COACH_INVITE_PARAM } from './links';

// FB16 S4b-UI (A5 #6): carry a coach invite token across sign-in in this tab only, off the address bar (same pattern as the assistant invite).
// Unlike the assistant token it is only peeked, so a reload on the accept screen still works; it is forgotten when the coach answers or closes the screen.
const KEY = 'parentplus.coach-invite';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Where = { search: string; pathname: string; hash: string };
const sessionStore = (): Store | null => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };
export function captureCoachInvite(o: { storage?: Store | null; location?: Where; replaceUrl?: (url: string) => void } = {}): boolean {
  if (!o.location && typeof globalThis.location === 'undefined') return false; // native apps have no address bar
  try {
    const loc = o.location ?? globalThis.location; const params = new URLSearchParams(loc.search); const token = params.get(COACH_INVITE_PARAM);
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;
    try { (o.storage ?? sessionStore())?.setItem(KEY, token); } catch { /* Without storage the token is lost on reload; the owner can resend. */ }
    params.delete(COACH_INVITE_PARAM); const q = params.toString();
    try { (o.replaceUrl ?? ((u: string) => globalThis.history.replaceState(null, '', u)))(`${loc.pathname}${q ? `?${q}` : ''}${loc.hash}`); } catch { /* Cosmetic: the token is already stored. */ }
    return true;
  } catch { return false; }
}
export function peekCoachInvite(storage: Store | null = sessionStore()): string | null {
  try { const v = storage?.getItem(KEY) ?? null; return v && /^[0-9a-f]{64}$/.test(v) ? v : null; } catch { return null; }
}
export function forgetCoachInvite(storage: Store | null = sessionStore()): void { try { storage?.removeItem(KEY); } catch { /* nothing to do */ } }
