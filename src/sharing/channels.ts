// A8: only public marketing text (page link and coach-approved public text) may leave the app. Child reports never do
// (src/privacy/childContentChannels.ts is a fixed policy). There is no WhatsApp link builder here: the V4 R-G2 allow-list
// keeps those in src/outbound, so the coach reaches WhatsApp through the system share sheet (D-V4P-L10-03).
import { safePageUrl } from '../creative';
import type { ShareKind } from './types';

export const shareAllowed = (kind: ShareKind): boolean => kind === 'public';

/** Facebook's own share page for the coach's public page (V6.5 section 4.2). It takes an address and no text (developers.facebook.com/support/faq, read 26 Dec 2026), so nothing else can go along. null: not the page's own address. */
export function facebookPageLink(page: { url: string; origin: string; names: string[]; ownAddress?: string | null }): string | null {
  const url = safePageUrl(page.url, page.origin, page.names, page.ownAddress); return url && `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}
