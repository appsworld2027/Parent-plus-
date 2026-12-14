// Module 22 Creative & Asset Engine: types (MODULE-CONTRACTS.md section 2, module 22; lane L9, W3.4–W3.6).
// Assets are generated on the device from the PUBLISHED page snapshot only (section 5.2; D-V4P-08). The snapshot shape is
// the structural minimum this engine reads; the Public Profile engine (module 21) maps its published snapshot onto it.

export type PublishStatus = 'published' | 'draft' | 'off';

// What an asset may show. Every field is public text the coach already published; nothing here is private.
export type AssetSnapshot = {
  status: PublishStatus;     // only 'published' renders anything (fail closed)
  version: number;           // published snapshot version; stamped on assets as sourceVersion (16.08)
  url: string;               // the public page link the QR encodes
  coachName: string;         // display name as published
  activity: string;
  area: string;
  ageGroup: string;
  about: string;
  timings: string[];         // structured published timings, e.g. 'Mon, Wed, Fri · 4:00 PM'
  groupName?: string;        // batch or academy name for the group icon (never a member count)
  feeText?: string;          // only when the coach typed fees publicly (poster)
};

export const ASSET_KINDS = ['card', 'dp', 'group', 'welcome', 'poster', 'status'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export type AssetTemplate = { kind: AssetKind; id: string; label: string; width: number; height: number; includesQr: boolean };

// Laid-out text, kept so tests (and the studio) can check contrast and placement (circle-safe DP).
export type PlacedText = { text: string; x: number; y: number; w: number; h: number; size: number; fill: string; bg: string };

export type RenderedAsset = { kind: AssetKind; svg: string; width: number; height: number; sourceVersion: number; hasQr: boolean; texts: PlacedText[] };

export type RenderFailure = { ok: false; reason: 'not_published' } | { ok: false; reason: 'missing_name' } | { ok: false; reason: 'unsafe_link' } | { ok: false; reason: 'no_roster' } | { ok: false; reason: 'unsafe_text'; field: keyof AssetSnapshot };
export type RenderResult = { ok: true; asset: RenderedAsset } | RenderFailure;

// Required on every render (QA #463): the roster's learner names (an empty list = no learners yet; missing = fail closed) and the
// app's own page origin (the QR and links may only carry https://<pageOrigin>/c/<token or readable slug>).
export type RenderContext = { learnerTokens: string[]; pageOrigin: string };

export type QrStyle = 'plain' | 'branded';
export type QrColours = { dark: string; light: string };
