// QA-PC-011 (PROVISIONAL, 7 Dec 2026): tap-to-open Parent invite link.
// The link carries the existing single-use, 48-hour, guardian-email-bound 64-character secret in the URL fragment.
// A fragment is never sent to a server or in a Referer header; the page removes it from the address bar at once and
// keeps it only in this tab's sessionStorage until it is placed in the Connect sheet. Coach approval is unchanged.
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Loc = { hash: string; pathname: string; search: string };
type Hist = { replaceState: (data: unknown, unused: string, url: string) => void; state?: unknown };
const key = 'parentplus.invite-link.v1';
const CODE = /^[0-9a-f]{64}$/;
const LIFETIME = 48 * 60 * 60 * 1000;

export function inviteLink(base: string, code: string): string {
  if (!CODE.test(code)) throw new Error('Invite not confirmed');
  return `${base.replace(/#.*$/, '')}#invite=${code}`;
}

export function takeInviteFromUrl(loc: Loc, history: Hist, storage: Store, now = Date.now()): string | null {
  const match = /^#invite=(.*)$/.exec(loc.hash ?? '');
  if (!match) return null;
  try { history.replaceState(history.state ?? null, '', `${loc.pathname}${loc.search}`); } catch { /* address bar keeps it; storage rules still apply */ }
  const code = match[1];
  if (!CODE.test(code)) return null;
  try { storage.setItem(key, JSON.stringify({ code, expires: now + LIFETIME })); return code; } catch { return null; }
}

export function readPendingInvite(storage: Store, now = Date.now()): string | null {
  try {
    const raw = storage.getItem(key); if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || typeof value.code !== 'string' || !CODE.test(value.code) || !Number.isFinite(value.expires) || value.expires <= now || value.expires > now + LIFETIME) { storage.removeItem(key); return null; }
    return value.code;
  } catch { try { storage.removeItem(key); } catch { /* ignore */ } return null; }
}

export function clearPendingInvite(storage: Store): void { try { storage.removeItem(key); } catch { /* ignore */ } }
