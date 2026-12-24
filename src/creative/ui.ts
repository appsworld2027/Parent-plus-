// Module 22 public UI entry (React). Kept apart from index.ts so engines and node tests stay React-free.
// exportPng: SVG → PNG on the device (web canvas, free; D-V4P-08). Fails closed with a reason where no canvas exists.
export { AssetStudio } from './AssetStudio';
export { CoachPhotoPicker } from './CoachPhotoPicker';
export { reencodeJpeg } from './reencode';
export type { CoachPhotoPickerProps } from './CoachPhotoPicker';
export type { AssetStudioProps, Exporter, ExportResult } from './AssetStudio';
import type { ExportResult } from './AssetStudio';
import type { CoachTheme } from '../identity';
import { renderAsset } from './assets';
import { programmePdf } from './pdf';
import type { AssetKind, AssetSnapshot, ProgrammeSheet, RenderContext } from './types';

export async function exportPng(svg: string, size: { w: number; h: number }): Promise<ExportResult> {
  try {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return { ok: false, reason: 'unsupported' };
    const canvas = document.createElement('canvas');
    canvas.width = size.w; canvas.height = size.h;
    const ctx = canvas.getContext?.('2d');
    if (!ctx || typeof canvas.toBlob !== 'function') return { ok: false, reason: 'unsupported' };
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('svg load')); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
    ctx.drawImage(img, 0, 0, size.w, size.h);
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/png'));
    return blob ? { ok: true, blob } : { ok: false, reason: 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

// Web download helper for onDownload (an anchor with the download attribute). No-op where there is no DOM.
export function saveFile(file: { name: string; blob: Blob }): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return false;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file.blob); a.download = file.name; a.click();
  URL.revokeObjectURL(a.href);
  return true;
}

// The files one format hands to the phone (PNG or PDF), made by the engines. Empty: nothing may be made or this device cannot make it.
export type ShareFileKind = 'qr' | 'brochure'; // the card, poster and WhatsApp pictures are drawn as their screens are: src/v6/identity/art.ts
const PNGS: Record<Exclude<ShareFileKind, 'brochure'>, AssetKind[]> = { qr: ['status'] };
export type MadeFile = { name: string; blob: Blob };
export const pictureName = (kind: AssetKind) => `coach-plus-${kind}.png`;
export async function makeFiles(kind: ShareFileKind, snap: AssetSnapshot, theme: CoachTheme, ctx: RenderContext, sheet: ProgrammeSheet): Promise<MadeFile[]> {
  if (kind === 'brochure') {
    const r = programmePdf(snap, theme, ctx, sheet);
    return r.ok ? [{ name: 'coach-plus-brochure.pdf', blob: new Blob([r.pdf as unknown as BlobPart], { type: 'application/pdf' }) }] : [];
  }
  const files: MadeFile[] = [];
  for (const k of PNGS[kind]) {
    const r = renderAsset(k, snap, theme, ctx);
    const out = r.ok ? await exportPng(r.asset.svg, { w: r.asset.width, h: r.asset.height }) : null;
    if (out?.ok) files.push({ name: pictureName(k), blob: out.blob });
  }
  return files;
}
