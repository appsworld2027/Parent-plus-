import { coachV6 } from '../ui/v6/flag';
import { COACH_INVITE_PARAM } from './links';

// FB16 S4b-UI (A5 #6): carry a coach invite token across sign-in, off the address bar (same pattern as the assistant invite).
// Unlike the assistant token it is only peeked, so a reload on the accept screen still works; it is forgotten when the coach answers or closes the screen.
const KEY = 'parentplus.coach-invite';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Where = { search: string; pathname: string; hash: string };
// V6: the invite must survive sign-up, verification and closing the browser, so it stays on the device until the coach finishes or closes it.
// The database still limits it: one use, 14 days, and it can be withdrawn.
const deviceStore = (): Store | null => { try { return (coachV6() ? globalThis.localStorage : globalThis.sessionStorage) ?? null; } catch { return null; } };
export function captureCoachInvite(o: { storage?: Store | null; location?: Where; replaceUrl?: (url: string) => void } = {}): boolean {
  if (!o.location && typeof globalThis.location === 'undefined') return false; // native apps have no address bar
  try {
    const loc = o.location ?? globalThis.location; const params = new URLSearchParams(loc.search); const token = params.get(COACH_INVITE_PARAM);
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;
    try { (o.storage ?? deviceStore())?.setItem(KEY, token); } catch { /* Without storage the token is lost on reload; the owner can resend. */ }
    params.delete(COACH_INVITE_PARAM); const q = params.toString();
    try { (o.replaceUrl ?? ((u: string) => globalThis.history.replaceState(null, '', u)))(`${loc.pathname}${q ? `?${q}` : ''}${loc.hash}`); } catch { /* Cosmetic: the token is already stored. */ }
    return true;
  } catch { return false; }
}
export function peekCoachInvite(storage: Store | null = deviceStore()): string | null {
  try { const v = storage?.getItem(KEY) ?? null; return v && /^[0-9a-f]{64}$/.test(v) ? v : null; } catch { return null; }
}
export function forgetCoachInvite(storage: Store | null = deviceStore()): void { try { storage?.removeItem(KEY); } catch { /* nothing to do */ } }

// V6: after the invited coach's last screen comes "Building your space". Said once, to whichever screen asks next.
const BUILD = 'parentplus.invited-build';
export function rememberInvitedBuild(storage: Store | null = deviceStore()): void { try { storage?.setItem(BUILD, '1'); } catch { /* they land on Today */ } }
export function takeInvitedBuild(storage: Store | null = deviceStore()): boolean {
  try { const yes = storage?.getItem(BUILD) === '1'; if (yes) storage!.removeItem(BUILD); return yes; } catch { return false; }
}
