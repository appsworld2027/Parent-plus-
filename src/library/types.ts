// Content library contracts (docs/product/coach-v6/06-CONTENT-LIBRARY.md). Types only.
export type Tone = 'playful' | 'friendly' | 'professional';
export type LibrarySubject = 'drawing' | 'phonetics' | 'gymnastics' | 'football' | 'any';
export type ThemeSlot = 'page.headline' | 'page.about' | 'roadmap.title' | 'poster.headline';
export type Vars = Record<string, string | number>;

export type ThemeCopy = Record<string, Record<Tone, Record<ThemeSlot, string[]>>>;   // themeId (or "any") → tone → slot → options
export type ToneCopy = Record<string, Record<Tone, string[]>>;                       // slot → tone → options
export type LibraryTheme = { id: string; subject: string; name: string; fits: string; default: boolean;
  colors: { glow: string; base: string; panelFrom: string; panelTo: string; activityFrom: string; activityTo: string } };
export type LibraryPalette = { id: string; subject: string; name: string; default: boolean; main: string; accent: string };
export type LookData = {
  themes: LibraryTheme[]; palettes: LibraryPalette[];
  fonts: { id: string; name: string; family: string; default: boolean }[];
  tones: { id: string; name: string }[]; textSizes: { id: string; name: string; scale: number }[];
  avatars: { id: string; name: string; skin: string; hair: string; default: boolean }[];
  roadmapBand: Record<string, { from: string; to: string; text: string }>;
  avatarOutfit: Record<string, string>; fallback: { subject: string; theme: string; palette: string };
};
export type Picture = { id: string; kind: string; subject: string; alt: string; status: string; gender?: string; name?: string; week?: number;
  files: { width: number; height: number; path: string }[] };
// The founders' published wording: "app|key", "tone|slot|tone" or "theme|slot|themeId|tone" → the live line. Anything missing uses the shipped line.
export type Release = { version: number; copy: Record<string, string> };
// What one coach chose. Every value is an id from the library; there is no free text.
export type CoachLook = { theme?: string | null; palette?: string | null; avatar?: string | null; tone?: string | null; font?: string | null; textSize?: string | null };
