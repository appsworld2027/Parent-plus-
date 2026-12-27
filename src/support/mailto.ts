import { SUPPORT_EMAIL } from '../config';

// ONB-R19: a mailto with a prefilled subject and body: app version, platform, screen. Nothing else is ever added: no account
// name, email, password, token or child data. Values are reduced to a short safe alphabet before they enter the message.
export type SupportContext = { version: string; platform: string; screen: string };
const SAFE_MAX = 60;
const safe = (v: unknown) => String(v ?? '').replace(/[^A-Za-z0-9 ._+\-/·>]/g, '').replace(/\s+/g, ' ').trim().slice(0, SAFE_MAX) || 'unknown';
// A screen name that looks like it carries an address, a secret or a key=value pair is dropped.
const scrub = (v: unknown) => /@|=|:/.test(String(v ?? '')) ? 'unknown' : safe(v);

export function supportMailto(ctx: SupportContext): string {
  const body = [
    'Hello Coach Plus support,', '', 'What happened:', '', '',
    'Please do not include passwords or any child details in this email.', '',
    '--- Added automatically ---',
    `App version: ${safe(ctx.version)}`, `Platform: ${safe(ctx.platform)}`, `Screen: ${scrub(ctx.screen)}`,
  ].join('\n');
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Coach Plus support')}&body=${encodeURIComponent(body)}`;
}
