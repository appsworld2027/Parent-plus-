// 3.08: the identity teaser "Made for you to share" that opens the sharing studio. Hidden for coaches without identity assets.
import type { Entitlements } from './types';

export type SharingTeaser = { title: string; description: string; action: 'open:sharing' };
export function sharingTeaser(ent: Entitlements, published: boolean): SharingTeaser | null {
  if (!ent.identityAssets) return null;
  return { title: 'Made for you to share', description: published ? 'Cards, QR, brochure and WhatsApp images' : 'Publish your page to unlock sharing', action: 'open:sharing' };
}
