// WhatsApp and Facebook for the coach's page (V6.5 section 4.2): opens the app the coach chose, else the phone's share sheet, else copies the link. The app never posts or sends (V6-R-67).
import { Linking, Platform } from 'react-native';
import { coachPageWhatsappLink, type OwnPage } from '../../outbound/coachPageWhatsapp';
import { facebookPageLink, shareGuard } from '../../sharing';
import { copy, shareLink } from './actions';

export type Channel = 'whatsapp' | 'facebook';
/** "opened-copied": the sentence waits to be pasted. "shared": the share sheet was open; whether the coach sent anything is not known. */
export type Opened = 'opened' | 'opened-copied' | 'shared' | 'copied' | 'failed';
/** A browser opens another app only straight from the tap, so nothing may be waited for before this. */
async function openOutside(link: string): Promise<boolean> {
  if (Platform.OS !== 'web') { try { await Linking.openURL(link); return true; } catch { return false; } }
  const tab = globalThis.open?.(link, '_blank'); if (!tab) return false;
  try { tab.opener = null; } catch { /* already another site's */ } return true;
}
export async function openPageIn(channel: Channel, page: OwnPage, words: { whatsapp: string; facebook: string; title: string }): Promise<Opened> {
  const link = channel === 'whatsapp' ? coachPageWhatsappLink(page, words.whatsapp) : facebookPageLink(page); if (!link) return 'failed';
  const text = channel === 'facebook' && !shareGuard(words.facebook, page.url, page.names) ? copy(words.facebook) : null; // begun before Facebook takes the front
  if (await openOutside(link)) return text && await text ? 'opened-copied' : 'opened';
  await text; return shareLink(page.url, words.title);
}
