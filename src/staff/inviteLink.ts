import { parseInviteToken } from './rules';

// G7 step 2 (IN-6): carry an assistant invite token across sign-in in this tab only. The token never stays in the address bar.
const KEY = 'parentplus.assistant-invite';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Where = { search: string; pathname: string; hash: string };
const sessionStore = (): Store | null => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };
export function captureInvite(o: { storage?: Store | null; location?: Where; replaceUrl?: (url: string) => void } = {}): boolean {
  if (!o.location && typeof globalThis.location === 'undefined') return false; // native apps have no address bar
  try {
    const loc = o.location ?? globalThis.location; const token = parseInviteToken(loc.search); if (!token) return false;
    try { (o.storage ?? sessionStore())?.setItem(KEY, token); } catch { /* Without storage the token is lost on reload; the owner can resend. */ }
    const rest = new URLSearchParams(loc.search); rest.delete('assistant_invite'); const q = rest.toString();
    try { (o.replaceUrl ?? ((u: string) => globalThis.history.replaceState(null, '', u)))(`${loc.pathname}${q ? `?${q}` : ''}${loc.hash}`); } catch { /* Cosmetic: the token is already stored. */ }
    return true;
  } catch { return false; }
}
// Returns the stored token once, then forgets it (success or failure alike).
export function takeInvite(storage: Store | null = sessionStore()): string | null {
  try { const v = storage?.getItem(KEY) ?? null; storage?.removeItem(KEY); return v && /^[0-9a-f]{64}$/.test(v) ? v : null; } catch { return null; }
}
// For a user who already has an academy: an invite link opened in that tab is not theirs to keep.
export function forgetInvite(storage: Store | null = sessionStore()): void { try { storage?.removeItem(KEY); } catch { /* nothing to do */ } }
/** An invitation waits in this tab; it is not taken. */
export function invitedAsAssistant(storage: Store | null = sessionStore()): boolean { try { return !!storage?.getItem(KEY); } catch { return false; } }
