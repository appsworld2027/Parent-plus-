// The fourth and last use of WhatsApp (V6.5 section 4.2, V6-R-67): the coach's own public page. No recipient: WhatsApp lets the coach pick the chat, and the app sends nothing.
// It takes no sentence: it reads the library's one line itself, in the founders' newest wording. A line with a child's name, a phone number or any link stays behind, and only the page's own https address goes; another address makes no link at all (V6-R-74).
// The other three uses are for one family each: familyWhatsapp.ts.
import { safePageUrl } from '../creative';
import type { Words } from '../library';
import { shareGuard } from '../sharing';

export type OwnPage = { url: string; /** Where the app runs. */ origin: string; /** The children on the coach's list. */ names: string[]; /** The address the server says is the coach's own name. */ ownAddress?: string | null };
/** Also "bit.ly/abc" and "coachplus.in". A missing space after a full stop looks the same; then too only the address goes. */
const LINK = /:\/\/|\b[\w-]+\.[a-z]{2,}\b/i;
export function coachPageWhatsappLink(page: OwnPage, /** The words of the library. */ t: Words): string | null {
  const url = safePageUrl(page.url, page.origin, page.names, page.ownAddress), text = t('pubshare.whatsapp-text').trim(); if (!url) return null;
  return `https://wa.me/?text=${encodeURIComponent(text && !LINK.test(text) && !shareGuard(text, url, page.names) ? `${text} ${url}` : url)}`; // R-G2 class page link: the coach's own public page only
}
