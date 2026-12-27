import type { CoachPhoto } from './photo';
import type { Language } from '../identity';
// Module 22 Creative & Asset Engine: types (MODULE-CONTRACTS.md section 2, module 22; lane L9, W3.4–W3.6).
// Assets are generated on the device from the PUBLISHED page snapshot only (section 5.2; D-V4P-08). The snapshot shape is
// the structural minimum this engine reads; the Public Profile engine (module 21) maps its published snapshot onto it.

export type PublishStatus = 'published' | 'draft' | 'off';

// What an asset may show. Every field is public text the coach already published; nothing here is private.
export type AssetSnapshot = {
  status: PublishStatus;     // only 'published' renders anything (fail closed)
  version: number;           // published snapshot version; stamped on assets as sourceVersion (16.08)
  url: string;               // the public page link the QR encodes
  ownAddress?: string;       // the part after /c/ that the server says is the coach's own name: a child of that name does not close it
  coachName: string;         // display name as published
  ownName?: string;          // the coach's name on their page: never printed; its words are the coach's also where a child has the same
  title?: string;            // the brochure's own title and the line under it, as its screen has them (V6)
  by?: string;
  activity: string;
  area: string;
  ageGroup: string;
  about: string;
  timings: string[];         // structured published timings, e.g. 'Mon, Wed, Fri · 4:00 PM'
  groupName?: string;        // batch or academy name for the group icon (never a member count)
  feeText?: string;          // only when the coach typed fees publicly (poster, brochure)
  roadmapThemes?: string[];  // APPROVED roadmap themes only (brochure 9.05); absent until the coach approves; empty: the file says nothing of a plan (V6)
  gains?: string[];          // what a child gains, the library's lines (V6 brochure)
  glance?: string;           // ages, days a week and minutes in one line (V6 brochure)
  bring?: string;            // what to bring, as published (welcome kit 9.06)
  howClassesRun?: string[];  // published class stages, e.g. ['Warm-up', 'Demo', 'Practice'] (welcome kit 9.06)
  photo?: CoachPhoto | null;  // the coach's own photo (D-V4P-13): card, picture, poster, brochure only; needs noChildren === true
};

export const ASSET_KINDS = ['card', 'dp', 'group', 'welcome', 'poster', 'status'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export const DOC_KINDS = ['brochure', 'kit'] as const;
export type DocKind = (typeof DOC_KINDS)[number];
export type TemplateKind = AssetKind | DocKind;
// Image templates are SVG (width × height in px); document templates are A4 PDFs (width × height in points).
export type AssetTemplate = { kind: TemplateKind; id: string; label: string; width: number; height: number; includesQr: boolean; format: 'svg' | 'pdf'; pages: number };

// Laid-out text, kept so tests (and the studio) can check contrast and placement (circle-safe DP).
export type PlacedText = { text: string; x: number; y: number; w: number; h: number; size: number; fill: string; bg: string };

export type RenderedAsset = { kind: AssetKind; svg: string; width: number; height: number; sourceVersion: number; hasQr: boolean; texts: PlacedText[] };

// Brochure fields the coach may edit before export (9.05). They pass the same guard as published text.
export type BrochureEdits = { headline?: string; intro?: string; closing?: string };
export type RenderFailure = { ok: false; reason: 'not_published' } | { ok: false; reason: 'missing_name' } | { ok: false; reason: 'unsafe_link' } | { ok: false; reason: 'no_roster' } | { ok: false; reason: 'bad_theme' } | { ok: false; reason: 'photo_unconfirmed' } | { ok: false; reason: 'photo_invalid' } | { ok: false; reason: 'unsafe_text'; field: keyof AssetSnapshot | keyof BrochureEdits } | { ok: false; reason: 'unprintable'; field: keyof AssetSnapshot | keyof BrochureEdits };
export type PdfResult = { ok: true; pdf: Uint8Array; pages: number; texts: PlacedText[] } | RenderFailure;
export type RenderResult = { ok: true; asset: RenderedAsset } | RenderFailure;

// Required on every render (QA #463): the roster's learner names (an empty list = no learners yet; missing = fail closed) and the
// app's own page origin (the QR and links may only carry https://<pageOrigin>/c/<token or readable slug>).
/** Draws words the built-in PDF fonts have no letters for (Hindi and other scripts). Sizes in points; `up`: from the picture's top to the line the letters stand on. */
export type Letters = { width: (text: string, size: number, bold: boolean) => number; picture: (text: string, size: number, bold: boolean, fill: string, bg: string) => { bytes: Uint8Array; width: number; height: number; w: number; h: number; up: number } };
export type RenderContext = { /** Only the brochure uses it; without it such words are refused with their field. */ letters?: Letters; /** The children's whole names; the guard makes its own tokens from them. */ learnerTokens: string[]; pageOrigin: string; language?: Language };  // 1.09: the coach's persona.language; English when absent

export type QrStyle = 'plain' | 'branded';
export type QrColours = { dark: string; light: string };
