// 9.12: one share message per format in English or Hindi. Text comes only from published fields plus the page link.
// Guard: no learner name (whole words, any case) and no contact detail other than the page link.
import { learnerTokens, validatePublic } from '../coachpage';
import { tr, type StringKey } from '../identity';
import { SHARE_FORMATS } from './types';
import type { ShareFormat, ShareLang, ShareResult, ShareSnapshot } from './types';

export const FORMAT_LABELS: Record<ShareFormat, string> = {
  page: 'Page link', card: 'Visiting card', dp: 'WhatsApp picture', group: 'Group icon', brochure: 'Brochure', qr: 'QR code', status: 'WhatsApp Status',
};

// Message wording lives in the identity string table (share.msg.<format>, English and Hindi) so Hindi is reviewed in one place.

// The guard is THE shared public-text validator (module 21, src/coachpage/index.ts; the server runs the same rules): lookalike,
// accented and other-script names, any-script digits, spelled-out contacts, bare domains and addresses are caught as on the page.
// The page link is removed first, so it is the only contact a message may carry.
export function shareGuard(text: string, url: string, learnerNames: string[], coachName = ''): string | null {
  const body = url ? text.split(url).join(' ') : text;
  const e = validatePublic(body, { learnerTokens: learnerTokens(learnerNames), learnerNames, coachIdentity: coachName });
  if (!e) return null;
  if (e.kind === 'child') return 'Remove learner names from your page before sharing.';
  if (e.kind === 'contact') return 'Share messages carry only your page link. Remove phone numbers, emails and other links.';
  return e.message;
}

export function shareText(snap: ShareSnapshot, format: ShareFormat, lang: ShareLang, learnerNames: string[]): ShareResult {
  if (!snap.published || !snap.url) return { ok: false, reason: 'Publish your page to get a link to share.' };
  const subject = snap.subject.trim() || 'Coaching';
  const key = (SHARE_FORMATS.includes(format) ? `share.msg.${format}` : 'share.msg.page') as StringKey;
  const text = tr(key, lang === 'hi' ? 'hi' : 'en', { subject, subjectLower: subject.toLowerCase(), name: snap.coachName.trim() || 'your coach', link: snap.url });
  const bad = shareGuard(text, snap.url, learnerNames, snap.coachName);
  return bad ? { ok: false, reason: bad } : { ok: true, text };
}
