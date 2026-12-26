// WhatsApp and Facebook for the coach's page (V6.5 section 4.2): opens the app the coach chose, else the phone's share sheet, else copies the link. The app never posts or sends (V6-R-67).
import { Linking, Platform } from 'react-native';
import type { Words } from '../../library';
import { coachPageWhatsappLink, type OwnPage } from '../../outbound/coachPageWhatsapp';
import { facebookPageLink, shareGuard } from '../../sharing';
import { copy, shareLink } from './actions';

export type Channel = 'whatsapp' | 'facebook';
/** "opened-copied": the sentence waits to be pasted. "shared": the share sheet was open; whether the coach sent anything is not known. */
export type Opened = 'opened' | 'opened-copied' | 'shared' | 'copied' | 'failed' | /** The page is no longer open to parents. */ 'closed';
export async function openPageIn(channel: Channel, page: OwnPage, t: Words, /** Read again before anything goes out: the coach may have closed the page on another phone (QA-DEF-15003). */ gone: () => Promise<boolean>): Promise<Opened> {
  const link = channel === 'whatsapp' ? coachPageWhatsappLink(page, t) : facebookPageLink(page); if (!link) return 'failed';
  const words = t('pubshare.facebook-text'), title = t('share.page-invite'), text = channel === 'facebook' && !shareGuard(words, page.url, page.names) ? copy(words) : null;
  if (Platform.OS !== 'web') {
    if (await gone()) return 'closed';
    return await Linking.openURL(link).then(() => true, () => false) ? text && await text ? 'opened-copied' : 'opened' : shareLink(page.url, title);
  }
  // Safari copies, opens a tab and opens the share sheet only in the tap itself (C1), so nothing is waited for before these. The tab opens empty and gets the link when the page has been read.
  const tab = globalThis.open?.('', '_blank') ?? null;
  if (!tab) { const did = shareLink(page.url, title); return await gone() ? 'closed' : did; }
  tab.opener = null; if (await gone()) { tab.close(); return 'closed'; }
  tab.location.href = link; return text && await text ? 'opened-copied' : 'opened';
}
