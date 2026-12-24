// Pure-JS PDF writer and the two document templates (9.05 brochure, 9.06 parent welcome kit; 16.06 PDF on the device).
// PDF 1.4, A4, the standard Helvetica fonts with WinAnsi encoding, uncompressed content streams: no library, no fonts
// to embed, no paid service. Characters outside WinAnsi are mapped (₹ → "Rs", dashes, quotes) or replaced with "?".
// Pure: no clock (no CreationDate), no randomness, so the same input gives byte-identical files.
import type { CoachTheme } from '../identity';
import { foldText } from '../coachpage';
import { unsafeField, unsafeText } from './guard';
import { glyphWidth } from './helvetica';
import { qrMatrix, safePageUrl } from './qr';
import { themeOk } from './theme';
import { ORIENT, restrip, type PreparedPhoto } from './photo';
import type { AssetSnapshot, BrochureEdits, PdfResult, PlacedText, ProgrammeSheet, RenderContext } from './types';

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
// QA #467 M1: real Helvetica widths (points) of the WinAnsi-encoded text.
export function textWidthPt(text: string, size: number, bold: boolean): number {
  let w = 0; for (const ch of winAnsi(text)) w += glyphWidth(ch.charCodeAt(0), bold); return (w * size) / 1000;
}
// Word wrap by real widths; a word longer than the line is broken by letters; the last kept line ends with "…" when text is cut.
function wrapPt(text: string, size: number, bold: boolean, maxW: number, maxLines: number): string[] {
  const fits = (s: string) => textWidthPt(s, size, bold) <= maxW;
  const pieces: string[] = [];
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    if (fits(word)) { pieces.push(word); continue; }
    let cur = ''; for (const ch of word) { if (cur && !fits(cur + ch)) { pieces.push(cur); cur = ''; } cur += ch; } if (cur) pieces.push(cur);
  }
  const lines: string[] = []; let cur = '';
  for (const p of pieces) { const next = cur ? `${cur} ${p}` : p; if (fits(next)) cur = next; else { if (cur) lines.push(cur); cur = p; } }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines); let last = kept[maxLines - 1];
  while (last.length > 1 && !fits(`${last.trimEnd()}…`)) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}
const pdfString = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const rgb = (hex: string) => { const v = parseInt(hex.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(c => (c / 255).toFixed(3)).join(' '); };
const n = (v: number) => Number(v.toFixed(2));

// One page being laid out top-down (y = distance from the top edge).
class Page {
  ops: string[] = []; texts: PlacedText[] = []; y = M; image: PreparedPhoto | null = null;
  rect(x: number, yTop: number, w: number, h: number, fill: string) { this.ops.push(`${rgb(fill)} rg ${n(x)} ${n(A4.h - yTop - h)} ${n(w)} ${n(h)} re f`); }
  text(t: string, x: number, baseline: number, size: number, fill: string, bg: string, bold = false) {
    const enc = winAnsi(t);
    this.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(fill)} rg ${n(x)} ${n(A4.h - baseline)} Td (${pdfString(enc)}) Tj ET`);
    this.texts.push({ text: enc, x, y: baseline - size * 0.8, w: textWidthPt(t, size, bold), h: size * 1.1, size, fill, bg });
  }
  // A wrapped paragraph on paper; returns nothing, moves the cursor.
  para(t: string, size: number, fill: string, opts: { bold?: boolean; maxLines?: number; gapAfter?: number; bg?: string; x?: number; w?: number } = {}) {
    const x = opts.x ?? M;
    for (const line of wrapPt(t, size, !!opts.bold, opts.w ?? TEXT_W, opts.maxLines ?? 6)) { this.y += size * 1.35; this.text(line, x, this.y, size, fill, opts.bg ?? PAPER, opts.bold); }
    this.y += opts.gapAfter ?? 6;
  }
  heading(t: string, theme: CoachTheme) { this.y += 10; this.para(t, 14, theme.base, { bold: true, maxLines: 1, gapAfter: 2 }); }
  // Header band in the coach accent with onAccent text (contrast chosen by themeFor).
  photo(img: PreparedPhoto, cx: number, cyTop: number, r: number) {
    this.image = img;
    // QA #489 M2: EXIF orientation, converted from screen (y down) to PDF (y up) by negating the off-diagonal terms.
    const [oa, ob, oc, od] = ORIENT[img.orientation] ?? ORIENT[1];
    const turn = img.orientation > 1 ? ` ${oa} ${-ob} ${-oc} ${od} 0 0 cm` : '';
    const cy = A4.h - cyTop, k = 0.5523 * r, s = 2 * r, sw = s * Math.max(1, img.width / img.height), sh = s * Math.max(1, img.height / img.width);
    this.ops.push(`q ${n(cx + r)} ${n(cy)} m ${n(cx + r)} ${n(cy + k)} ${n(cx + k)} ${n(cy + r)} ${n(cx)} ${n(cy + r)} c ${n(cx - k)} ${n(cy + r)} ${n(cx - r)} ${n(cy + k)} ${n(cx - r)} ${n(cy)} c ${n(cx - r)} ${n(cy - k)} ${n(cx - k)} ${n(cy - r)} ${n(cx)} ${n(cy - r)} c ${n(cx + k)} ${n(cy - r)} ${n(cx + r)} ${n(cy - k)} ${n(cx + r)} ${n(cy)} c W n 1 0 0 1 ${n(cx)} ${n(cy)} cm${turn} ${n(sw)} 0 0 ${n(sh)} ${n(-sw / 2)} ${n(-sh / 2)} cm /Im1 Do Q`);
  }
  band(theme: CoachTheme, eyebrow: string, title: string, photo: PreparedPhoto | null = null) {
    this.rect(0, 0, A4.w, 150, theme.accent);
    this.y = 40;
    const w = photo ? TEXT_W - 140 : TEXT_W; // the header text wraps short of the photo
    if (photo) this.photo(photo, A4.w - M - 55, 75, 55);
    this.para(eyebrow, 13, theme.onAccent, { bold: true, maxLines: 1, bg: theme.accent, gapAfter: 4, w });
    this.para(title, 24, theme.onAccent, { bold: true, maxLines: 2, bg: theme.accent, w });
    this.y = 170;
  }
  qr(url: string, x: number, yTop: number, size: number, dark: string) {
    const m = qrMatrix(url), cell = size / (m.length + 8);
    this.rect(x, yTop, size, size, PAPER);
    m.forEach((row, r) => row.forEach((on, c) => { if (on) this.ops.push(`${rgb(dark)} rg ${n(x + (c + 4) * cell)} ${n(A4.h - yTop - (r + 5) * cell)} ${n(cell)} ${n(cell)} re f`); }));
  }
}

// D-V4P-13: the coach's own JPEG photo (metadata already stripped), clipped to a circle. Only JPEG embeds directly (DCTDecode).
const COMPONENTS: Record<number, string> = { 1: '/DeviceGray', 3: '/DeviceRGB', 4: '/DeviceCMYK' };
function jpegComponents(b: Uint8Array): number {
  let p = 2;
  while (p + 9 < b.length) { const m = b[p + 1], len = (b[p + 2] << 8) | b[p + 3]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return b[p + 9]; p += 2 + len; }
  return 0;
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
    let xobj = '';
    if (p.image) {
      const id = 5 + pages.length * 2 + i, bytes = Array.from(p.image.bytes, c => String.fromCharCode(c)).join('');
      objs[id] = `<< /Type /XObject /Subtype /Image /Width ${p.image.width} /Height ${p.image.height} /ColorSpace ${COMPONENTS[jpegComponents(p.image.bytes)] ?? '/DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n${bytes}\nendstream`;
      xobj = ` /XObject << /Im1 ${id} 0 R >>`;
    }
    objs[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobj} >> /Contents ${pageIds[i] + 1} 0 R >>`;
    objs[pageIds[i] + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets: number[] = [];
  for (let id = 1; id < objs.length; id++) { offsets[id] = out.length; out += `${id} 0 obj\n${objs[id] ?? 'null'}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(out, c => c.charCodeAt(0) & 255);
}

// QA #467 M2: the welcome kit never carries fees. One check over EVERY printed field, on the raw text (Devanagari words) and on
// the shared fold (src/coachpage foldText: any script's digits → 0-9, lookalikes, zero-width removed).
const FEE_RAW = /₹|रुपय|रुपए|रु\.?\s*[०-९0-9]|पैसे|शुल्क|फीस|[०-९0-9]\s*\/\s*-?\s*(महीना|महीने|माह|क्लास)/;
// Money only when an amount sits next to a money word or a period ("pay attention", "charge your tablet", "monthly recital" pass).
const FEE_FOLD = /\brs\.?\s*[0-9]|[0-9]\s*(rs|rupees?|bucks|inr)\b|\binr\b|\brupees?\b|\bfees?\b|\bpay(ment|able)?s?\s+(of\s+)?(rs|inr|[0-9])|[0-9]\s*(\/|-)?\s*(charges?|payment)\b|\bcharges?\s+(of\s+)?(rs|inr|[0-9])|\bmonthly\s+(rs|inr|[0-9])|[0-9]\s*(\/|-)\s*(month|mo|mon|class|session|week|wk|hr|hour)\b|[0-9]\s*(for|a|per|each|every)\s+(a\s+|one\s+|each\s+)?(month|class|session|week|hour|lesson)\b/;
export const hasFee = (t: string) => FEE_RAW.test(t) || FEE_FOLD.test(foldText(t).toLowerCase());
const KIT_FIELDS = ['coachName', 'activity', 'area', 'timings', 'bring', 'howClassesRun'] as const;
// 16.06: the PDF fonts print Latin letters only. Text they cannot print (Hindi) is refused with the field name, never printed as "?".
const printable = (t: string) => !winAnsi(t.replace(/\?/g, '')).includes('?');
function unprintableOf(snap: AssetSnapshot, fields: (keyof AssetSnapshot)[], edits: BrochureEdits = {}): (keyof AssetSnapshot | keyof BrochureEdits) | null {
  for (const k of fields) { const v = snap[k]; if ((Array.isArray(v) ? v : [v ?? '']).some(t => typeof t === 'string' && !printable(t))) return k; }
  for (const [k, v] of Object.entries(edits) as [keyof BrochureEdits, unknown][]) if (typeof v === 'string' && !printable(v)) return k;
  return null;
}
type Fail = Exclude<PdfResult, { ok: true }>;
function gate(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext, edits: BrochureEdits = {}): { fail: Fail } | { url: string; photo: PreparedPhoto | null } {
  if (!snap || snap.status !== 'published' || !snap.url.trim()) return { fail: { ok: false, reason: 'not_published' } };
  if (!ctx || !Array.isArray(ctx.learnerTokens)) return { fail: { ok: false, reason: 'no_roster' } };
  if (!themeOk(theme)) return { fail: { ok: false, reason: 'bad_theme' } };
  const url = safePageUrl(snap.url, ctx.pageOrigin ?? '', ctx.learnerTokens);
  if (!url) return { fail: { ok: false, reason: 'unsafe_link' } };
  if (!snap.coachName.trim()) return { fail: { ok: false, reason: 'missing_name' } };
  const bad = unsafeField(snap, ctx.learnerTokens) ?? unsafeText(edits, ctx.learnerTokens);
  if (bad) return { fail: { ok: false, reason: 'unsafe_text', field: bad } };
  // D-V4P-13: a photo needs the "no children in this photo" confirmation; its bytes are re-checked and re-stripped.
  if (!snap.photo) return { url, photo: null };
  if (snap.photo.noChildren !== true) return { fail: { ok: false, reason: 'photo_unconfirmed' } };
  const ph = restrip(snap.photo);
  return ph ? { url, photo: ph } : { fail: { ok: false, reason: 'photo_invalid' } };
}
const timingsOf = (s: AssetSnapshot) => (s.timings.filter(x => x.trim()).length ? s.timings.filter(x => x.trim()) : ['Timings to be confirmed']);
const done = (pages: Page[]): PdfResult => ({ ok: true, pdf: writePdf(pages), pages: pages.length, texts: pages.flatMap(p => p.texts) });

// 9.05: two A4 pages from the published page fields and the APPROVED roadmap themes; headline, intro and closing are
// editable before export and pass the same guard.
export function brochurePdf(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext, edits: BrochureEdits = {}): PdfResult {
  const g = gate(snap, theme, ctx, edits);
  if ('fail' in g || !snap) return 'fail' in g ? g.fail : { ok: false, reason: 'not_published' };
  const unprintable = unprintableOf(snap, ['coachName', 'activity', 'ageGroup', 'area', 'about', 'timings', 'roadmapThemes'], edits);
  if (unprintable) return { ok: false, reason: 'unprintable', field: unprintable };
  const name = snap.coachName.trim(), act = snap.activity.trim() || 'Classes';
  const p1 = new Page();
  p1.band(theme, `${act} programme`, edits.headline?.trim() || `${act} with ${name}`, g.photo?.mime === 'image/jpeg' ? g.photo : null);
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
  p2.qr(g.url, M, qrTop, 150, theme.base);
  p2.y = qrTop + 150;
  p2.para('Scan to see the page', 11, INK_MUTED, { maxLines: 1 });
  if (edits.closing?.trim()) p2.para(edits.closing.trim(), 13, theme.base, { bold: true, maxLines: 3 });
  return done([p1, p2]);
}

/** V6's brochure: the words of its screen, then every class time and the code of the page. The same rules decide first. */
export function programmePdf(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext, sheet: ProgrammeSheet): PdfResult {
  const g = gate(snap, theme, ctx);
  if ('fail' in g || !snap) return 'fail' in g ? g.fail : { ok: false, reason: 'not_published' };
  const said = { title: sheet.title, by: sheet.by, gains: sheet.gains.join(' \u00b7 '), glance: sheet.glance };
  if (unsafeText(said, ctx.learnerTokens)) return { ok: false, reason: 'unsafe_text', field: 'headline' };
  const unprintable = unprintableOf(snap, ['coachName', 'activity', 'timings']); if (unprintable) return { ok: false, reason: 'unprintable', field: unprintable };
  if (Object.values(said).some(t => !printable(t))) return { ok: false, reason: 'unprintable', field: 'headline' };
  const pages = [new Page()], END = A4.h - M, page = () => pages[pages.length - 1], room = (h: number) => { if (page().y + h > END) { pages.push(new Page()); page().rect(0, 0, A4.w, 10, theme.accent); } };
  page().band(theme, sheet.by, sheet.title, g.photo?.mime === 'image/jpeg' ? g.photo : null);
  page().heading(sheet.gainTitle, theme);
  for (const gain of sheet.gains) page().para(`\u2022 ${gain}`, 12, theme.base, { maxLines: 2, gapAfter: 0 });
  page().heading(sheet.glanceTitle, theme); page().para(sheet.glance, 12, theme.base, { maxLines: 3 });
  const times = snap.timings.filter(t => t.trim());
  if (times.length) page().heading(sheet.timesTitle, theme);
  for (const t of times) { room(40); page().para(t, 12, theme.base, { maxLines: 2, gapAfter: 0 }); }
  room(200); const top = page().y + 12; page().qr(g.url, M, top, 150, theme.base); page().y = top + 150; page().para(sheet.scan, 11, INK_MUTED, { maxLines: 1 });
  return done(pages);
}

// 9.06: one A4 page for a family that just joined. No fees, no promotion.
export function welcomeKitPdf(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext): PdfResult {
  const g = gate(snap, theme, ctx);
  if ('fail' in g || !snap) return 'fail' in g ? g.fail : { ok: false, reason: 'not_published' };
  for (const f of KIT_FIELDS) { const v = snap[f]; if ((Array.isArray(v) ? v : [v ?? '']).some(t => hasFee(String(t)))) return { ok: false, reason: 'unsafe_text', field: f }; }
  const unprintable = unprintableOf(snap, ['coachName', 'activity', 'area', 'timings', ...KIT_FIELDS]);
  if (unprintable) return { ok: false, reason: 'unprintable', field: unprintable };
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
