// Module 22 asset templates (9.01–9.04, 9.07, 9.08; 16.05 template library; 16.06 engine; 9.14 / 16.08 staleness).
// Pure: published snapshot + theme in, SVG out. Same input → byte-identical SVG (idempotent per coach, kind, version).
// Illustrations only (D-V4P-13): decorative shapes in the coach accent; never a photo or an external image.
import { resolveLanguage, tr, type CoachTheme, type Language } from '../identity';
import { unsafeField, xml } from './guard';
import { line, wrap, type TextSpec } from './layout';
import { qrMatrix, qrSvg, safePageUrl } from './qr';
import { themeOk } from './theme';
import { hasFee } from './pdf';
import { base64, ORIENT, restrip, type PreparedPhoto } from './photo';
import { ASSET_KINDS, type AssetKind, type TemplateKind, type AssetSnapshot, type AssetTemplate, type PlacedText, type RenderContext, type RenderResult } from './types';

export const TEMPLATES: readonly AssetTemplate[] = [
  { kind: 'card', id: '9.01', label: 'Visiting card', width: 1050, height: 600, includesQr: true, format: 'svg', pages: 1 },
  { kind: 'dp', id: '9.02', label: 'WhatsApp picture', width: 640, height: 640, includesQr: false, format: 'svg', pages: 1 },
  { kind: 'group', id: '9.03', label: 'Group icon', width: 640, height: 640, includesQr: false, format: 'svg', pages: 1 },
  { kind: 'welcome', id: '9.04', label: 'Group welcome', width: 1080, height: 1080, includesQr: false, format: 'svg', pages: 1 },
  { kind: 'poster', id: '9.07', label: 'Class announcement', width: 1080, height: 1350, includesQr: true, format: 'svg', pages: 1 },
  { kind: 'status', id: '9.08', label: 'WhatsApp Status', width: 1080, height: 1920, includesQr: true, format: 'svg', pages: 1 },
  { kind: 'brochure', id: '9.05', label: 'Programme brochure', width: 595.28, height: 841.89, includesQr: true, format: 'pdf', pages: 2 },
  { kind: 'kit', id: '9.06', label: 'Parent welcome kit', width: 595.28, height: 841.89, includesQr: false, format: 'pdf', pages: 1 },
];
// Image (SVG) templates, in ASSET_KINDS order.
export const IMAGE_TEMPLATES = TEMPLATES.filter((t): t is AssetTemplate & { kind: AssetKind } => t.format === 'svg');
export const templateFor = (kind: TemplateKind) => TEMPLATES.find(t => t.kind === kind)!;

class Doc {
  parts: string[] = []; texts: PlacedText[] = []; hasQr = false;
  constructor(readonly theme: CoachTheme) {}
  add(svg: string) { this.parts.push(svg); }
  // A wrapped block; returns the baseline after the last line.
  block(text: string, spec: Omit<TextSpec, 'text'>, x: number, y: number, maxW: number, maxLines: number, gap = 1.25): number {
    let yy = y;
    for (const t of wrap(text, spec.size, maxW, maxLines)) { const l = line({ ...spec, text: t }, x, yy); this.add(l.svg); this.texts.push(l.placed); yy += spec.size * gap; }
    return yy;
  }
  qr(url: string, x: number, y: number, size: number) { this.add(qrSvg(qrMatrix(url), 'branded', this.theme, size, { x, y }).svg); this.hasQr = true; }
}

// Decorative illustration: soft accent shapes (no people, no photos).
const dots = (t: CoachTheme, cx: number, cy: number, r: number) =>
  `<g fill="${t.accent}"><circle cx="${cx}" cy="${cy}" r="${r}" opacity="0.9"/><circle cx="${cx + r * 1.6}" cy="${cy + r * 0.5}" r="${r * 0.55}" opacity="0.6"/><circle cx="${cx - r * 1.3}" cy="${cy + r * 0.9}" r="${r * 0.35}" opacity="0.45"/></g>`;

// D-V4P-13: the coach's own photo, clipped to a circle, as a data URI of the metadata-stripped bytes (never an external link).
// QA #489: the EXIF orientation is applied here (rotate/flip about the circle centre) and the image carries alt text.
const photoSvg = (kind: string, p: PreparedPhoto, t: CoachTheme, cx: number, cy: number, r: number, name: string) => {
  const [a, b, c, d] = ORIENT[p.orientation] ?? ORIENT[1];
  const turn = p.orientation > 1 ? ` transform="translate(${cx} ${cy}) matrix(${a} ${b} ${c} ${d} 0 0) translate(${-cx} ${-cy})"` : '';
  return `<clipPath id="coach-photo-${kind}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
    `<image clip-path="url(#coach-photo-${kind})" href="data:${p.mime};base64,${base64(p.bytes)}" role="img" aria-label="${xml(`Photo of ${name}`)}" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" preserveAspectRatio="xMidYMid slice"${turn}/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.accent}" stroke-width="4"/>`;
};

const timingsOf = (s: AssetSnapshot, lang: Language) => (s.timings.filter(x => x.trim()).length ? s.timings.filter(x => x.trim()) : [tr('asset.timingsTbc', lang)]);

function draw(kind: AssetKind, s: AssetSnapshot, t: CoachTheme, photo: PreparedPhoto | null, lang: Language): Doc {
  const d = new Doc(t);
  const { width: W, height: H } = templateFor(kind);
  d.add(`<rect width="${W}" height="${H}" fill="${t.base}"/>`);
  const on = (size: number, fill: string, weight: TextSpec['weight'] = 400, bg = t.base, anchor: TextSpec['anchor'] = 'start') => ({ size, fill, weight, bg, anchor });
  const name = s.coachName.trim(), act = s.activity.trim() || tr('asset.classes', lang);
  switch (kind) {
    case 'card': {
      d.add(photo ? photoSvg(kind, photo, t, 930, 80, 55, name) : dots(t, 960, 70, 34));
      let y = d.block(act, on(30, t.accent, 600), 60, 110, 600, 1);
      y = d.block(name, on(56, t.text, 700), 60, y + 30, 620, 2, 1.15);
      if (s.area.trim()) y = d.block(s.area, on(28, t.muted), 60, y + 6, 620, 1);
      if (s.ageGroup.trim()) y = d.block(s.ageGroup, on(28, t.muted), 60, y, 620, 1);
      y += 14;
      for (const tm of timingsOf(s, lang).slice(0, 3)) y = d.block(tm, on(28, t.text), 60, y, 620, 1);
      d.qr(s.url, 740, 150, 250);
      d.block(tr('asset.scanDetails', lang), on(24, t.muted, 400, t.base, 'middle'), 865, 450, 280, 1);
      break;
    }
    case 'dp':
    case 'group': {
      // WhatsApp crops pictures and group icons to the central circle: all text stays inside a 300 px radius band.
      d.add(`<circle cx="320" cy="320" r="300" fill="${t.surface}" stroke="${t.accent}" stroke-width="10"/>`);
      d.add(kind === 'dp' && photo ? photoSvg(kind, photo, t, 320, 160, 75, name) : dots(t, 300, 170, 30));
      const mid = (size: number, fill: string, weight: TextSpec['weight'] = 400) => on(size, fill, weight, t.surface, 'middle');
      if (kind === 'dp') {
        d.block(act, mid(32, t.accent, 600), 320, 270, 520, 1);
        d.block(name, mid(44, t.text, 700), 320, 330, 520, 2, 1.2);
      } else {
        const y = d.block(s.groupName?.trim() || act, mid(48, t.text, 700), 320, 315, 500, 2, 1.18);
        d.block(tr('asset.with', lang, { name }), mid(30, t.muted), 320, Math.max(y, 380) + 4, 500, 1);
      }
      break;
    }
    case 'welcome': {
      d.add(dots(t, 540, 230, 70));
      d.block(tr('asset.welcome', lang), on(96, t.accent, 700, t.base, 'middle'), 540, 470, 960, 1);
      const y = d.block(tr('asset.withBoth', lang, { activity: act, name }), on(52, t.text, 600, t.base, 'middle'), 540, 580, 960, 2, 1.2);
      d.block(tr('asset.welcomePrivate', lang), on(34, t.muted, 400, t.base, 'middle'), 540, y + 50, 900, 2);
      break;
    }
    case 'poster': {
      d.add(dots(t, 920, 120, 56));
      if (photo) d.add(photoSvg(kind, photo, t, 220, 1080, 130, name));
      let y = d.block(act, on(40, t.accent, 600), 80, 160, 760, 1);
      y = d.block(name, on(72, t.text, 700), 80, y + 40, 920, 2, 1.12);
      for (const v of [s.ageGroup, s.area]) if (v.trim()) y = d.block(v, on(36, t.muted), 80, y + 4, 920, 1);
      y += 24;
      for (const tm of timingsOf(s, lang).slice(0, 4)) y = d.block(tm, on(36, t.text), 80, y, 920, 1);
      if (s.feeText?.trim()) y = d.block(s.feeText, on(36, t.text, 600), 80, y + 16, 920, 2);
      d.qr(s.url, 690, 930, 300);
      d.block(tr('asset.scanPage', lang), on(28, t.muted, 400, t.base, 'middle'), 840, 1290, 380, 1);
      break;
    }
    case 'status': {
      d.add(dots(t, 540, 260, 90));
      let y = d.block(act, on(56, t.accent, 600, t.base, 'middle'), 540, 520, 960, 1);
      y = d.block(name, on(84, t.text, 700, t.base, 'middle'), 540, y + 50, 960, 2, 1.12);
      if (s.area.trim()) y = d.block(s.area, on(40, t.muted, 400, t.base, 'middle'), 540, y + 10, 960, 1);
      y += 30;
      for (const tm of timingsOf(s, lang).slice(0, 3)) y = d.block(tm, on(40, t.text, 400, t.base, 'middle'), 540, y, 960, 1);
      if (s.about.trim()) d.block(s.about, on(36, t.muted, 400, t.base, 'middle'), 540, y + 40, 940, 3);
      d.qr(s.url, 330, 1380, 420);
      d.block(tr('asset.scanPage', lang), on(36, t.muted, 400, t.base, 'middle'), 540, 1880, 900, 1);
      break;
    }
  }
  return d;
}

// 16.06: render one asset from the published snapshot. Fails closed for anything not published or not safe.
export function renderAsset(kind: AssetKind, snap: AssetSnapshot | null, theme: CoachTheme, ctx: RenderContext): RenderResult {
  if (!snap || snap.status !== 'published' || !snap.url.trim()) return { ok: false, reason: 'not_published' };
  if (!ctx || !Array.isArray(ctx.learnerTokens)) return { ok: false, reason: 'no_roster' };
  if (!themeOk(theme)) return { ok: false, reason: 'bad_theme' };
  const url = safePageUrl(snap.url, ctx.pageOrigin ?? '', ctx.learnerTokens, snap.ownAddress);
  if (!url) return { ok: false, reason: 'unsafe_link' };
  if (!snap.coachName.trim()) return { ok: false, reason: 'missing_name' };
  const bad = unsafeField(snap, ctx.learnerTokens);
  if (bad) return { ok: false, reason: 'unsafe_text', field: bad };
  // 9.04: the group welcome image never shows fees (same check as the welcome kit, QA #467 M2).
  if (kind === 'welcome') for (const f of ['activity', 'coachName'] as const) if (hasFee(snap[f])) return { ok: false, reason: 'unsafe_text', field: f };
  const { width, height } = templateFor(kind);
  // D-V4P-13: a photo needs the explicit "no children in this photo" confirmation; its bytes are re-checked and re-stripped here.
  let photo: PreparedPhoto | null = null;
  if (snap.photo) {
    if (snap.photo.noChildren !== true) return { ok: false, reason: 'photo_unconfirmed' };
    const p = restrip(snap.photo);
    if (!p) return { ok: false, reason: 'photo_invalid' };
    if (kind === 'card' || kind === 'dp' || kind === 'poster') photo = p;
  }
  const d = draw(kind, { ...snap, url }, theme, photo, resolveLanguage(ctx.language));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-kind="${kind}" data-source-version="${snap.version}">${d.parts.join('')}</svg>`;
  return { ok: true, asset: { kind, svg, width, height, sourceVersion: snap.version, hasQr: d.hasQr, texts: d.texts } };
}

// 9.14 / 16.08: an asset is stale when the published version moved on, or the page is no longer published.
export function isStale(asset: { sourceVersion: number }, snap: AssetSnapshot | null): boolean {
  return !snap || snap.status !== 'published' || asset.sourceVersion !== snap.version;
}

export { ASSET_KINDS };
