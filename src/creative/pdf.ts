// Pure-JS PDF writer and the two document templates (9.05 brochure, 9.06 parent welcome kit; 16.06 PDF on the device).
// PDF 1.4, A4, the standard Helvetica fonts with WinAnsi encoding, uncompressed content streams: no library, no fonts
// to embed, no paid service. Characters outside WinAnsi are mapped (₹ → "Rs", dashes, quotes) or replaced with "?".
// Pure: no clock (no CreationDate), no randomness, so the same input gives byte-identical files.
import type { CoachTheme } from '../identity';
import { unsafeField, unsafeText } from './guard';
import { wrap } from './layout';
import { qrMatrix } from './qr';
import type { AssetSnapshot, BrochureEdits, PdfResult, PlacedText, RenderContext } from './types';

export const A4 = { w: 595.28, h: 841.89 } as const;
const M = 40; // page margin in points
const TEXT_W = A4.w - 2 * M;
const PAPER = '#FFFFFF';
const INK_MUTED = '#3F5466'; // 7.6:1 on white

const WIN: Record<string, number> = { '₹': -1, '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };
export function winAnsi(s: string): string {
  let out = '';
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (ch === '₹') out += 'Rs ';
    else if (WIN[ch] !== undefined) out += String.fromCharCode(WIN[ch]);
    else if ((code >= 0x20 && code < 0x7f) || (code >= 0xa0 && code <= 0xff)) out += ch;
    else out += '?';
  }
  return out.replace(/Rs {2,}/g, 'Rs ');
}
const pdfString = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const rgb = (hex: string) => { const v = parseInt(hex.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(c => (c / 255).toFixed(3)).join(' '); };
const n = (v: number) => Number(v.toFixed(2));

// One page being laid out top-down (y = distance from the top edge).
class Page {
  ops: string[] = []; texts: PlacedText[] = []; y = M;
  rect(x: number, yTop: number, w: number, h: number, fill: string) { this.ops.push(`${rgb(fill)} rg ${n(x)} ${n(A4.h - yTop - h)} ${n(w)} ${n(h)} re f`); }
  text(t: string, x: number, baseline: number, size: number, fill: string, bg: string, bold = false) {
    const enc = winAnsi(t);
    this.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(fill)} rg ${n(x)} ${n(A4.h - baseline)} Td (${pdfString(enc)}) Tj ET`);
    this.texts.push({ text: enc, x, y: baseline - size * 0.8, w: [...t].length * size * 0.6, h: size * 1.1, size, fill, bg });
  }
  // A wrapped paragraph on paper; returns nothing, moves the cursor.
  para(t: string, size: number, fill: string, opts: { bold?: boolean; maxLines?: number; gapAfter?: number; bg?: string; x?: number; w?: number } = {}) {
    const x = opts.x ?? M;
    for (const line of wrap(t, size, opts.w ?? TEXT_W, opts.maxLines ?? 6)) { this.y += size * 1.35; this.text(line, x, this.y, size, fill, opts.bg ?? PAPER, opts.bold); }
    this.y += opts.gapAfter ?? 6;
  }
  heading(t: string, theme: CoachTheme) { this.y += 10; this.para(t, 14, theme.base, { bold: true, maxLines: 1, gapAfter: 2 }); }
  // Header band in the coach accent with onAccent text (contrast chosen by themeFor).
  band(theme: CoachTheme, eyebrow: string, title: string) {
    this.rect(0, 0, A4.w, 150, theme.accent);
    this.y = 40;
    this.para(eyebrow, 13, theme.onAccent, { bold: true, maxLines: 1, bg: theme.accent, gapAfter: 4 });
    this.para(title, 24, theme.onAccent, { bold: true, maxLines: 2, bg: theme.accent });
    this.y = 170;
  }
  qr(url: string, x: number, yTop: number, size: number, dark: string) {
    const m = qrMatrix(url), cell = size / (m.length + 8);
    this.rect(x, yTop, size, size, PAPER);
    m.forEach((row, r) => row.forEach((on, c) => { if (on) this.ops.push(`${rgb(dark)} rg ${n(x + (c + 4) * cell)} ${n(A4.h - yTop - (r + 5) * cell)} ${n(cell)} ${n(cell)} re f`); }));
  }
}

function writePdf(pages: Page[]): Uint8Array {
  const objs: string[] = [];
  const pageIds = pages.map((_, i) => 5 + i * 2);
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((p, i) => {
    const content = p.ops.join('\n');
    objs[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageIds[i] + 1} 0 R >>`;
    objs[pageIds[i] + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets: number[] = [];
  for (let id = 1; id < objs.length; id++) { offsets[id] = out.length; out += `${id} 0 obj\n${objs[id]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(out, c => c.charCodeAt(0) & 255);
}

function gate(snap: AssetSnapshot | null, ctx: RenderContext, edits: BrochureEdits = {}): Exclude<PdfResult, { ok: true }> | null {
  if (!snap || snap.status !== 'published' || !snap.url.trim()) return { ok: false, reason: 'not_published' };
  if (!snap.coachName.trim()) return { ok: false, reason: 'missing_name' };
  const bad = unsafeField(snap, ctx.learnerTokens) ?? unsafeText(edits, ctx.learnerTokens);
  return bad ? { ok: false, reason: 'unsafe_text', field: bad } : null;
}
const timingsOf = (s: AssetSnapshot) => (s.timings.filter(x => x.trim()).length ? s.timings.filter(x => x.trim()) : ['Timings to be confirmed']);
const done = (pages: Page[]): PdfResult => ({ ok: true, pdf: writePdf(pages), pages: pages.length, texts: pages.flatMap(p => p.texts) });

// 9.05: two A4 pages from the published page fields and the APPROVED roadmap themes; headline, intro and closing are
// editable before export and pass the same guard.
export function brochurePdf(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext = {}, edits: BrochureEdits = {}): PdfResult {
  const stop = gate(snap, ctx, edits);
  if (stop || !snap) return stop!;
  const name = snap.coachName.trim(), act = snap.activity.trim() || 'Classes';
  const p1 = new Page();
  p1.band(theme, `${act} programme`, edits.headline?.trim() || `${act} with ${name}`);
  p1.heading('About the classes', theme);
  p1.para(edits.intro?.trim() || snap.about, 12, theme.base, { maxLines: 12 });
  p1.heading('Who and where', theme);
  for (const v of [snap.ageGroup, snap.area]) if (v.trim()) p1.para(v, 12, INK_MUTED, { maxLines: 1, gapAfter: 0 });
  p1.heading('Class times', theme);
  for (const t of timingsOf(snap).slice(0, 6)) p1.para(t, 12, theme.base, { maxLines: 1, gapAfter: 0 });
  p1.heading('Fees', theme);
  p1.para(snap.feeText?.trim() || 'Fees: ask the coach', 12, theme.base, { maxLines: 2 });

  const p2 = new Page();
  p2.rect(0, 0, A4.w, 10, theme.accent);
  p2.heading('What we will cover', theme);
  const themes = (snap.roadmapThemes ?? []).filter(t => t.trim());
  if (themes.length) themes.slice(0, 12).forEach((t, i) => p2.para(`Week ${i + 1} · ${t}`, 12, theme.base, { maxLines: 1, gapAfter: 0 }));
  else p2.para('Weekly themes are shared once the coach approves the plan.', 12, INK_MUTED, { maxLines: 2 });
  p2.heading('How you hear about your child', theme);
  p2.para(`Updates arrive privately in Parent Plus after ${name} reviews them.`, 12, theme.base, { maxLines: 2 });
  p2.heading('See the page', theme);
  const qrTop = p2.y + 12;
  p2.qr(snap.url.trim(), M, qrTop, 150, theme.base);
  p2.y = qrTop + 150;
  p2.para('Scan to see the page', 11, INK_MUTED, { maxLines: 1 });
  if (edits.closing?.trim()) p2.para(edits.closing.trim(), 13, theme.base, { bold: true, maxLines: 3 });
  return done([p1, p2]);
}

// 9.06: one A4 page for a family that just joined. No fees, no promotion.
export function welcomeKitPdf(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext = {}): PdfResult {
  const stop = gate(snap, ctx);
  if (stop || !snap) return stop!;
  const name = snap.coachName.trim(), act = snap.activity.trim() || 'classes';
  const p = new Page();
  p.band(theme, 'Parent welcome kit', `Welcome to ${act} with ${name}`);
  p.heading('Class times', theme);
  for (const t of timingsOf(snap).slice(0, 6)) p.para(t, 12, theme.base, { maxLines: 1, gapAfter: 0 });
  if (snap.area.trim()) p.para(snap.area, 12, INK_MUTED, { maxLines: 1 });
  p.heading('What to bring', theme);
  p.para(snap.bring?.trim() || 'Your coach will tell you before the first class.', 12, theme.base, { maxLines: 4 });
  p.heading('How classes run', theme);
  const stages = (snap.howClassesRun ?? []).filter(s => s.trim());
  p.para(stages.length ? stages.join(' — ') : 'Your coach will explain on the first day.', 12, theme.base, { maxLines: 3 });
  p.heading('How you hear about your child', theme);
  p.para(`Updates arrive privately in Parent Plus after ${name} reviews them.`, 12, theme.base, { maxLines: 2 });
  p.para('Nothing about your child is posted in groups or shared outside the app.', 12, INK_MUTED, { maxLines: 2 });
  return done([p]);
}
