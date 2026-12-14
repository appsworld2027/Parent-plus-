// 9.12: one share message per format in English or Hindi. Text comes only from published fields plus the page link.
// Guard: no learner name (whole words, any case) and no contact detail other than the page link.
import type { ShareFormat, ShareLang, ShareResult, ShareSnapshot } from './types';

export const FORMAT_LABELS: Record<ShareFormat, string> = {
  page: 'Page link', card: 'Visiting card', dp: 'WhatsApp picture', group: 'Group icon', brochure: 'Brochure', qr: 'QR code', status: 'WhatsApp Status',
};

const EN: Record<ShareFormat, (s: string, n: string, l: string) => string> = {
  page: (s, n, l) => `${s} classes with ${n}: details for parents are here: ${l}`,
  card: (s, _n, l) => `Hello! Here is my coaching card for ${s.toLowerCase()} classes. More at ${l}`,
  dp: (s, n, l) => `${n} · ${s} classes. Details for parents: ${l}`,
  group: s => `Welcome to our ${s.toLowerCase()} group. Class updates for your child arrive privately in Parent Plus.`,
  brochure: (s, _n, l) => `Our ${s.toLowerCase()} programme for the next four weeks. Details: ${l}`,
  qr: (s, _n, l) => `Scan to see my ${s.toLowerCase()} classes: ${l}`,
  status: (s, _n, l) => `New ${s.toLowerCase()} batch timings are on my page: ${l}`,
};
const HI: Record<ShareFormat, (s: string, n: string, l: string) => string> = {
  page: (s, n, l) => `${n} के साथ ${s} क्लास: अभिभावकों के लिए जानकारी यहाँ है: ${l}`,
  card: (s, _n, l) => `नमस्ते! ${s} क्लास के लिए मेरा कार्ड। अधिक जानकारी: ${l}`,
  dp: (s, n, l) => `${n} · ${s} क्लास। जानकारी: ${l}`,
  group: s => `हमारे ${s} ग्रुप में स्वागत है। बच्चे की अपडेट Parent Plus में निजी रूप से आएगी।`,
  brochure: (_s, _n, l) => `अगले चार हफ़्तों का कार्यक्रम: ${l}`,
  qr: (_s, _n, l) => `मेरी क्लास देखने के लिए स्कैन करें: ${l}`,
  status: (_s, _n, l) => `नई बैच टाइमिंग मेरे पेज पर: ${l}`,
};

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CONTACT = [/@/, /https?:\/\//i, /www\./i, /\d(?:[^\d]{0,3}\d){7,}/];
// Returns a reason when the text must not be shared, or null when it is safe.
export function shareGuard(text: string, url: string, learnerNames: string[]): string | null {
  const body = text.split(url).join(' ').replace(/\p{Cf}/gu, '');
  for (const name of learnerNames) {
    const n = name.trim(); if (!n) continue;
    if (new RegExp(`(^|[^\\p{L}\\p{N}])${esc(n)}($|[^\\p{L}\\p{N}])`, 'iu').test(body)) return 'Remove learner names from your page before sharing.';
  }
  if (CONTACT.some(re => re.test(body))) return 'Share messages carry only your page link. Remove phone numbers, emails and other links.';
  return null;
}

export function shareText(snap: ShareSnapshot, format: ShareFormat, lang: ShareLang, learnerNames: string[]): ShareResult {
  if (!snap.published || !snap.url) return { ok: false, reason: 'Publish your page to get a link to share.' };
  const table = lang === 'hi' ? HI : EN;
  const make = table[format] ?? table.page;
  const text = make(snap.subject.trim() || 'Coaching', snap.coachName.trim() || 'your coach', snap.url);
  const bad = shareGuard(text, snap.url, learnerNames);
  return bad ? { ok: false, reason: bad } : { ok: true, text };
}
