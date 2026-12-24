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
import { brochurePdf } from './pdf';
import type { AssetKind, AssetSnapshot, Letters, RenderContext } from './types';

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
/** Letters of any script, drawn with the phone's own fonts. Nothing where there is no canvas: the engine then refuses what it cannot print. */
export function browserLetters(): Letters | undefined {
  const g = typeof document === 'undefined' ? null : document.createElement('canvas').getContext?.('2d'); if (!g) return undefined;
  const DOTS = 4, font = (size: number, bold: boolean) => `${bold ? 700 : 400} ${size}px Helvetica, Arial, sans-serif`;
  return {
    width: (t, size, bold) => { g.font = font(size, bold); return g.measureText(t).width; },
    picture: (t, size, bold, fill, bg) => {
      g.font = font(size, bold); const m = g.measureText(t), w = Math.ceil(m.width) + 2, up = m.actualBoundingBoxAscent + 0.5, h = up + m.actualBoundingBoxDescent + 0.5 /* only as high as its letters: its ground must not cover the line above */, el = document.createElement('canvas'); el.width = Math.ceil(w * DOTS); el.height = Math.ceil(h * DOTS);
      const p = el.getContext('2d')!; p.fillStyle = bg; p.fillRect(0, 0, el.width, el.height); p.scale(DOTS, DOTS); p.font = font(size, bold); p.fillStyle = fill; p.textBaseline = 'alphabetic'; p.fillText(t, 0, up);
      return { bytes: Uint8Array.from(atob(el.toDataURL('image/jpeg', 0.92).split(',')[1]), c => c.charCodeAt(0)), width: el.width, height: el.height, w: el.width / DOTS, h: el.height / DOTS, up };
    },
  };
}
export async function makeFiles(kind: ShareFileKind, snap: AssetSnapshot, theme: CoachTheme, ctx: RenderContext): Promise<MadeFile[]> {
  if (kind === 'brochure') {
    const r = brochurePdf(snap, theme, { ...ctx, letters: browserLetters() });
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
