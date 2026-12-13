// Module M2 theme (requirements 2.01, 2.05, 2.06, 2.10). Layers 1, 2 and 5 of ARCHITECTURE.md section 13.
// Values are copied from the V4 palette so this engine stays free of React Native imports.
import type { AccentKey, PackCode } from '../curriculum';

export const ACCENTS: Record<AccentKey, string> = { peach: '#F5C6A2', lavender: '#CDBBEB', mint: '#AEDFC8', gold: '#F2D58A', rose: '#F1B9C7', sky: '#3ABEFF' };
export type ThemeKey = AccentKey | 'v4';
export type CoachTheme = { key: ThemeKey; base: string; surface: string; raised: string; text: string; muted: string; accent: string; onAccent: string };

const FOUNDATION = { base: '#0C1722', surface: '#132231', raised: '#1C2F40', text: '#FFFFFF', muted: '#9EB2C4' } as const;
// The original V4 appearance ("Return to original look").
export const V4_THEME: CoachTheme = { key: 'v4', ...FOUNDATION, accent: '#3ABEFF', onAccent: '#0C1722' };

const channel = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
// WCAG 2.x contrast ratio.
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Avatar style is deliberately not an input: appearance never follows gender (ARCHITECTURE.md section 12).
export function themeFor(persona: { themeKey: AccentKey; avatar?: unknown } | null): CoachTheme {
  if (!persona || !(persona.themeKey in ACCENTS)) return V4_THEME;
  const accent = ACCENTS[persona.themeKey];
  const onAccent = contrastRatio(FOUNDATION.base, accent) >= contrastRatio('#FFFFFF', accent) ? FOUNDATION.base : '#FFFFFF';
  return { key: persona.themeKey, ...FOUNDATION, accent, onAccent };
}

export type ThemePreview = { shown: AccentKey | null; saved: AccentKey | null;
  preview(key: AccentKey | null): ThemePreview; confirm(): ThemePreview; cancel(): ThemePreview };
// 2.10: trying a look changes what is shown, never what is saved, until the coach confirms.
export function themePreview(saved: AccentKey | null, shown: AccentKey | null = saved): ThemePreview {
  return { shown, saved, preview: key => themePreview(saved, key), confirm: () => themePreview(shown, shown), cancel: () => themePreview(saved, saved) };
}

const KNOWN: PackCode[] = ['drawing', 'phonetics', 'gymnastics', 'general'];
export type IllustrationSlot = 'hero' | 'activity' | 'plan' | 'roadmap' | 'page' | 'insight';
export function illustrationKey(pack: PackCode, slot: IllustrationSlot): string {
  return `${KNOWN.includes(pack) ? pack : 'general'}/${slot}`;
}
