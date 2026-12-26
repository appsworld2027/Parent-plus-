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
  // A browser opens a tab only straight from the tap: it opens empty and gets the link when the page has been read.
  const web = Platform.OS !== 'web' ? null : globalThis.open?.('', '_blank') ?? null; if (web) web.opener = null;
  if (await gone()) { web?.close(); return 'closed'; }
  const words = t('pubshare.facebook-text'), text = channel === 'facebook' && !shareGuard(words, page.url, page.names) ? copy(words) : null; // begun before Facebook takes the front
  let opened = !!web; if (web) web.location.href = link; else if (Platform.OS !== 'web') opened = await Linking.openURL(link).then(() => true, () => false);
  if (opened) return text && await text ? 'opened-copied' : 'opened';
  await text; return shareLink(page.url, t('share.page-invite'));
}
