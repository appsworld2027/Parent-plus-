// What both public pages do around the page itself: the head for search engines and link previews, and one counted view.
import { recordPageEvent, type PageEventClient } from '../analytics/record';
import { pageHead, type PageHead, type PageRef, type PublicPageV2 } from './pageV2';

// 8.14: search engines and link previews (web only). The rules live in pageHead (pure, tested).
export function headMetaEntries(h: PageHead): ['name' | 'property', string, string][] {
  return [['name', 'robots', h.robots], ['name', 'description', h.description], ...Object.entries(h.og).map(([k, v]): ['name' | 'property', string, string] => [k.startsWith('twitter:') ? 'name' : 'property', k, v])];
}
// The one place the app builds the head after a load: it passes the page origin so og:image / og:url / twitter:card are set.
// NOTE (8.14): these tags are written by script, so crawlers that do not run JavaScript (WhatsApp, Facebook) do not read them; that needs a server-side head.
export function headForLoad(r: PublicPageV2 | null, kind: PageRef['kind'], picture?: string): PageHead { return pageHead(r, kind, globalThis.location?.origin, picture); }
// 10.14: one counted view per ref per page load (a re-render or a reload of the component never double counts). Fire and forget.
const viewed = new Set<string>();
export async function recordViewOnce(client: PageEventClient | null | undefined, ref: PageRef): Promise<void> {
  if (viewed.has(ref.ref)) return; viewed.add(ref.ref); await recordPageEvent(client, ref.ref, 'view');
}
