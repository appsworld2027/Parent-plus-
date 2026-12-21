// Onboarding v2 (addendum A10, R13): pull an invite out of pasted text (a bare link, a code, or a whole WhatsApp message).
// The pasted text is untrusted data: nothing in it is executed, opened or followed except one own-domain invite token, and even that
// is never trusted; a server validates it later. Unknown hosts are never accepted or opened. Pure, no network, no React.
import { COACH_INVITE_PARAM } from '../spaces/links';

/** Hosts whose links may carry an invite. Exact match, https only. Add the real custom domain here when it exists (Unknown today). */
export const INVITE_HOSTS: readonly string[] = ['parent-plus-varcel.vercel.app', 'parent-plus-varcel-git-mm-development-appsworld2027.vercel.app'];
export const INVITE_TOKEN_RE = /^[0-9a-f]{64}$/;
const MAX_INPUT = 20_000;
const URL_RE = /[a-z][a-z0-9+.-]*:\/\/[^\s<>"]+/gi;
const TRAILING = /[)\]}>.,;!?*_'"]+$/;
const BARE_CODE = /(?<![0-9A-Za-z/=?&#:@.%_-])[0-9a-fA-F]{64}(?![0-9A-Za-z_/=?&#%-])/;
const BAD_LENGTH_CODE = /(?<![0-9A-Za-z/=?&#:@.%_-])[0-9a-fA-F]{32,}(?![0-9A-Za-z_/=?&#%-])/;

export type NoneReason = 'empty' | 'not-a-code' | 'malformed' | 'no-invite';
export type InviteParse =
  | { kind: 'token'; token: string; ignoredLinks: number }
  | { kind: 'code'; token: string; ignoredLinks: number }
  | { kind: 'none'; reason: NoneReason }
  | { kind: 'foreign'; host: string };

function ownOrigin(o: string | undefined): string | null { try { return o ? new URL(o).origin : null; } catch { return null; } }

export function parseInvite(input: string, opts: { ownOrigin?: string } = {}): InviteParse {
  const text = typeof input === 'string' ? input.slice(0, MAX_INPUT) : '';
  if (!text.trim()) return { kind: 'none', reason: 'empty' };
  const own = ownOrigin(opts.ownOrigin);
  const urls = (text.match(URL_RE) ?? []).map(u => u.replace(TRAILING, ''));
  let valid: string | null = null, malformed = false, noInvite = false, foreignHost = '';
  for (const raw of urls) {
    let u: URL; try { u = new URL(raw); } catch { continue; }
    const ours = (u.protocol === 'https:' && !u.username && !u.password && !u.port && INVITE_HOSTS.includes(u.hostname.toLowerCase())) || (!!own && u.origin === own && !u.username && !u.password);
    if (!ours) { foreignHost ||= u.hostname.toLowerCase(); continue; }
    const t = u.pathname === '/' ? u.searchParams.get(COACH_INVITE_PARAM) : null;
    if (t === null) { noInvite = true; continue; }
    if (INVITE_TOKEN_RE.test(t.toLowerCase())) { valid ??= t.toLowerCase(); } else malformed = true;
  }
  if (valid) return { kind: 'token', token: valid, ignoredLinks: urls.length - 1 };
  const rest = text.replace(URL_RE, ' ');
  const code = BARE_CODE.exec(rest);
  if (code) return { kind: 'code', token: code[0].toLowerCase(), ignoredLinks: urls.length };
  if (malformed) return { kind: 'none', reason: 'malformed' };
  if (noInvite) return { kind: 'none', reason: 'no-invite' };
  if (foreignHost) return { kind: 'foreign', host: foreignHost };
  if (BAD_LENGTH_CODE.test(rest)) return { kind: 'none', reason: 'malformed' };
  return { kind: 'none', reason: 'not-a-code' };
}
