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
import type { AssetSnapshot, BrochureEdits, Letters, PdfResult, PlacedText, RenderContext } from './types';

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
const printable = (t: string) => !winAnsi(t.replace(/\?/g, '')).includes('?');
// QA #467 M1: real Helvetica widths (points) of the WinAnsi-encoded text.
export function textWidthPt(text: string, size: number, bold: boolean): number {
  let w = 0; for (const ch of winAnsi(text)) w += glyphWidth(ch.charCodeAt(0), bold); return (w * size) / 1000;
}
// Word wrap by real widths; a word longer than the line is broken by letters; the last kept line ends with "…" when text is cut.
/** The letters a reader sees: a vowel sign stays with its consonant. */
const signs = (t: string): string[] => (typeof Intl !== 'undefined' && 'Segmenter' in Intl ? Array.from(new Intl.Segmenter().segment(t), x => x.segment) : [...t]);
function wrapPt(text: string, size: number, bold: boolean, maxW: number, maxLines: number, width: typeof textWidthPt = textWidthPt): string[] {
  const fits = (s: string) => width(s, size, bold) <= maxW;
  const pieces: string[] = [];
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    if (fits(word)) { pieces.push(word); continue; }
    let cur = ''; for (const ch of signs(word)) { if (cur && !fits(cur + ch)) { pieces.push(cur); cur = ''; } cur += ch; } if (cur) pieces.push(cur);
  }
  const lines: string[] = []; let cur = '';
  for (const p of pieces) { const next = cur ? `${cur} ${p}` : p; if (fits(next)) cur = next; else { if (cur) lines.push(cur); cur = p; } }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines); let last = kept[maxLines - 1];
  while (last.length > 1 && !fits(`${last.trimEnd()}…`)) last = signs(last).slice(0, -1).join('');
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}
const pdfString = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const rgb = (hex: string) => { const v = parseInt(hex.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(c => (c / 255).toFixed(3)).join(' '); };
const utf16 = (t: string) => Array.from({ length: t.length }, (_, i) => t.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join('');
const n = (v: number) => Number(v.toFixed(2));

/** A font without shapes, for unseen text only: a number for each letter used, and the table that tells a reader which letter it is. */
class Unseen {
  private codes = new Map<string, string>();
  write(t: string): string { return [...t].map(ch => { const known = this.codes.get(ch), code = known ?? (this.codes.size + 1).toString(16).toUpperCase().padStart(4, '0'); if (!known) this.codes.set(ch, code); return code; }).join(''); }
  /** The four objects from `first` on; none when nothing was written. */
  objects(first: number): string[] {
    if (!this.codes.size) return [];
    const rows = [...this.codes].map(([ch, code]) => `<${code}> <${utf16(ch)}>`), blocks: string[] = [];
    for (let i = 0; i < rows.length; i += 100) { const part = rows.slice(i, i + 100); blocks.push(`${part.length} beginbfchar\n${part.join('\n')}\nendbfchar`); } // a block holds 100 at most
    const map = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
    return [`<< /Type /Font /Subtype /Type0 /BaseFont /Unseen /Encoding /Identity-H /DescendantFonts [${first + 1} 0 R] /ToUnicode ${first + 3} 0 R >>`,
      `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Unseen /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${first + 2} 0 R /DW 1000 >>`,
      '<< /Type /FontDescriptor /FontName /Unseen /Flags 4 /FontBBox [0 -200 1000 900] /ItalicAngle 0 /Ascent 900 /Descent -200 /CapHeight 700 /StemV 80 >>',
      `<< /Length ${map.length} >>\nstream\n${map}\nendstream`];
  }
}

// One page being laid out top-down (y = distance from the top edge).
class Page {
  ops: string[] = []; texts: PlacedText[] = []; y = M; image: PreparedPhoto | null = null; drawn: { bytes: Uint8Array; width: number; height: number }[] = [];
  constructor(readonly letters?: Letters, readonly unseen = new Unseen()) {}
  width = (t: string, size: number, bold: boolean) => (this.letters && !printable(t) ? this.letters.width(t, size, bold) : textWidthPt(t, size, bold));
  rect(x: number, yTop: number, w: number, h: number, fill: string) { this.ops.push(`${rgb(fill)} rg ${n(x)} ${n(A4.h - yTop - h)} ${n(w)} ${n(h)} re f`); }
  text(t: string, x: number, baseline: number, size: number, fill: string, bg: string, bold = false) {
    if (this.letters && !printable(t)) { // drawn as a picture; the same words stand under it as unseen text, as wide as the picture, so every reader finds them (QA-DEF-13804)
      const p = this.letters.picture(t, size, bold, fill, bg); this.drawn.push(p);
      this.ops.push(`q ${n(p.w)} 0 0 ${n(p.h)} ${n(x)} ${n(A4.h - baseline + p.up - p.h)} cm /L${this.drawn.length} Do Q`);
      this.ops.push(`q BT 3 Tr /F3 ${size} Tf ${n(100 * p.w / ([...t].length * size))} Tz ${n(x)} ${n(A4.h - baseline)} Td <${this.unseen.write(t)}> Tj ET Q`);
      this.texts.push({ text: t, x, y: baseline - size * 0.8, w: p.w, h: size * 1.1, size, fill, bg }); return;
    }
    const enc = winAnsi(t);
    this.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(fill)} rg ${n(x)} ${n(A4.h - baseline)} Td (${pdfString(enc)}) Tj ET`);
    this.texts.push({ text: enc, x, y: baseline - size * 0.8, w: textWidthPt(t, size, bold), h: size * 1.1, size, fill, bg });
  }
  // A wrapped paragraph on paper; returns nothing, moves the cursor.
  para(t: string, size: number, fill: string, opts: { bold?: boolean; maxLines?: number; gapAfter?: number; bg?: string; x?: number; w?: number } = {}) {
    const x = opts.x ?? M;
    for (const line of wrapPt(t, size, !!opts.bold, opts.w ?? TEXT_W, opts.maxLines ?? 6, this.width)) { this.y += size * 1.35; this.text(line, x, this.y, size, fill, opts.bg ?? PAPER, opts.bold); }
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
  /** The screen's own title and the line under it (V6-SCR-36). */
  titled(theme: CoachTheme, title: string, by: string) {
    this.rect(0, 0, A4.w, 150, theme.accent); this.y = 40;
    this.para(title, 24, theme.onAccent, { bold: true, maxLines: 2, bg: theme.accent, gapAfter: 2 }); if (by.trim()) this.para(by, 13, theme.onAccent, { maxLines: 1, bg: theme.accent });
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
  let next = 5 + pages.length * 3; // after the pages, their contents and one photo each
  const words = pages[0]?.unseen.objects(next) ?? [], unseen = words.length ? ` /F3 ${next} 0 R` : ''; words.forEach(o => { objs[next++] = o; }); // all pages of a file write with the first one's
  pages.forEach((p, i) => {
    const content = p.ops.join('\n'), pictures: string[] = [];
    p.drawn.forEach((d, k) => { const bytes = Array.from(d.bytes, c => String.fromCharCode(c)).join(''); objs[next] = `<< /Type /XObject /Subtype /Image /Width ${d.width} /Height ${d.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n${bytes}\nendstream`; pictures.push(`/L${k + 1} ${next++} 0 R`); });
    if (p.image) {
      const id = 5 + pages.length * 2 + i, bytes = Array.from(p.image.bytes, c => String.fromCharCode(c)).join('');
      objs[id] = `<< /Type /XObject /Subtype /Image /Width ${p.image.width} /Height ${p.image.height} /ColorSpace ${COMPONENTS[jpegComponents(p.image.bytes)] ?? '/DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n${bytes}\nendstream`;
      pictures.push(`/Im1 ${id} 0 R`);
    }
    const xobj = pictures.length ? ` /XObject << ${pictures.join(' ')} >>` : '';
    objs[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R${unseen} >>${xobj} >> /Contents ${pageIds[i] + 1} 0 R >>`;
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
  const url = safePageUrl(snap.url, ctx.pageOrigin ?? '', ctx.learnerTokens, snap.ownAddress);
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
// "Mon · 4 PM · Beginners" and "Wed · 4 PM · Beginners" are one line, "Mon, Wed · 4 PM · Beginners": a week of many classes stays readable and none is left out.
function weekLines(s: AssetSnapshot): string[] {
  const lines = new Map<string, string[]>();
  for (const t of timingsOf(s)) { const m = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) · (.+)$/.exec(t.trim()), key = m ? m[2] : `= ${t}`; lines.set(key, [...(lines.get(key) ?? []), m ? m[1] : t]); }
  return [...lines].map(([rest, days]) => (rest.startsWith('= ') ? days[0] : `${[...new Set(days)].join(', ')} · ${rest}`));
}
const done = (pages: Page[]): PdfResult => ({ ok: true, pdf: writePdf(pages), pages: pages.length, texts: pages.flatMap(p => p.texts) });

// 9.05: two A4 pages from the published page fields and the APPROVED roadmap themes; headline, intro and closing are
// editable before export and pass the same guard.
export function brochurePdf(snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext, edits: BrochureEdits = {}): PdfResult {
  const g = gate(snap, theme, ctx, edits);
  if ('fail' in g || !snap) return 'fail' in g ? g.fail : { ok: false, reason: 'not_published' };
  const unprintable = ctx.letters ? null : unprintableOf(snap, ['coachName', 'title', 'by', 'activity', 'ageGroup', 'area', 'about', 'timings', 'roadmapThemes', 'gains', 'glance'], edits);
  if (unprintable) return { ok: false, reason: 'unprintable', field: unprintable };
  const name = snap.coachName.trim(), act = snap.activity.trim() || 'Classes';
  const unseen = new Unseen(); let p1 = new Page(ctx.letters, unseen); const first = [p1];
  /** Goes on on a new page when `need` points do not fit any more. */
  const room = (need: number) => { if (p1.y + need <= A4.h - M) return; p1 = new Page(ctx.letters, unseen); p1.rect(0, 0, A4.w, 10, theme.accent); first.push(p1); };
  if (snap.title?.trim()) p1.titled(theme, snap.title, snap.by ?? '');
  else p1.band(theme, `${act} programme`, edits.headline?.trim() || `${act} with ${name}`, g.photo?.mime === 'image/jpeg' ? g.photo : null);
  const gains = (snap.gains ?? []).filter(g => g.trim());
  if (gains.length) { p1.heading('What your child will gain', theme); for (const g of gains) p1.para(`• ${g}`, 12, theme.base, { maxLines: 1, gapAfter: 0 }); }
  if (snap.glance?.trim()) { p1.heading('At a glance', theme); p1.para(snap.glance, 12, theme.base, { maxLines: 2 }); }
  const about = edits.intro?.trim() || snap.about;
  if (about.trim()) { p1.heading('About the classes', theme); p1.para(about, 12, theme.base, { maxLines: 12 }); }
  if (snap.ageGroup.trim() || snap.area.trim()) p1.heading('Who and where', theme);
  for (const v of [snap.ageGroup, snap.area]) if (v.trim()) p1.para(v, 12, INK_MUTED, { maxLines: 1, gapAfter: 0 });
  room(60); p1.heading('Class times', theme);
  for (const t of weekLines(snap)) { room(34); p1.para(t, 12, theme.base, { maxLines: 2, gapAfter: 0 }); }
  room(70); p1.heading('Fees', theme);
  p1.para(snap.feeText?.trim() || 'Fees: ask the coach', 12, theme.base, { maxLines: 2 });

  const p2 = new Page(ctx.letters, unseen);
  p2.rect(0, 0, A4.w, 10, theme.accent);
  const silent = snap.roadmapThemes?.length === 0; if (!silent) p2.heading('What we will cover', theme);
  const themes = (snap.roadmapThemes ?? []).filter(t => t.trim());
  if (themes.length) themes.slice(0, 12).forEach((t, i) => p2.para(`Week ${i + 1} · ${t}`, 12, theme.base, { maxLines: 1, gapAfter: 0 }));
  else if (!silent) p2.para('Weekly themes are shared once the coach approves the plan.', 12, INK_MUTED, { maxLines: 2 });
  p2.heading('How you hear about your child', theme);
  p2.para(`Updates arrive privately in Parent Plus after ${name} reviews them.`, 12, theme.base, { maxLines: 2 });
  p2.heading('See the page', theme);
  const qrTop = p2.y + 12;
  p2.qr(g.url, M, qrTop, 150, theme.base);
  p2.y = qrTop + 150;
  p2.para('Scan to see the page', 11, INK_MUTED, { maxLines: 1 });
  if (edits.closing?.trim()) p2.para(edits.closing.trim(), 13, theme.base, { bold: true, maxLines: 3 });
  return done([...first, p2]);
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
