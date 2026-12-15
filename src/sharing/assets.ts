// Adapter to the Creative & Asset Engine (module 22, lane L9, src/creative/index.ts).
// TODO(L9): once lane L9 (P135) merges src/creative, return its rendered asset (card, DP, group icon, brochure, QR, status)
// from the published snapshot here. Until then the page link works and image formats say the image is coming.
import type { ShareFormat } from './types';

export type ShareAsset = { kind: 'link' } | { kind: 'pending'; note: string };
export function assetFor(format: ShareFormat): ShareAsset {
  return format === 'page' ? { kind: 'link' } : { kind: 'pending', note: 'Image coming soon. Share the message and link meanwhile.' };
}
