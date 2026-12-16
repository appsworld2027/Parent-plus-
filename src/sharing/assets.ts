// Adapter to the Creative & Asset Engine (module 22, lane L9, src/creative). The images and PDFs themselves are made, guarded and
// downloaded by the asset studio on the same screen ("Made for you to share"), from the same published snapshot; this module
// owns the message that goes with them (9.12) and the share controls (9.13). So an image format points to the studio's download.
import type { ShareFormat } from './types';

export type ShareAsset = { kind: 'link' } | { kind: 'image'; note: string };
export function assetFor(format: ShareFormat): ShareAsset {
  return format === 'page' ? { kind: 'link' } : { kind: 'image', note: 'The picture is in the images above: download it, then share it with this message.' };
}
