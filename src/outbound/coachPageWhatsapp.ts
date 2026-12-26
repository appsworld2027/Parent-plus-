// The fourth and last use of WhatsApp (V6.5 section 4.2, V6-R-67): the coach's own public page. No recipient: WhatsApp lets the coach pick the chat, and the app sends nothing.
// Only a library sentence and the page's own https address can go in; another address makes no link at all, and a sentence with a child's name or a phone number stays behind (V6-R-74).
// The other three uses are for one family each: familyWhatsapp.ts.
import { safePageUrl } from '../creative';
import { shareGuard } from '../sharing';

export type OwnPage = { url: string; /** Where the app runs. */ origin: string; /** The children on the coach's list. */ names: string[] };
export function coachPageWhatsappLink(page: OwnPage, sentence: string): string | null {
  const url = safePageUrl(page.url, page.origin, page.names), text = sentence.trim(); if (!url) return null;
  return `https://wa.me/?text=${encodeURIComponent(text && !shareGuard(text, url, page.names) ? `${text} ${url}` : url)}`; // R-G2 class page link: the coach's own public page only
}
