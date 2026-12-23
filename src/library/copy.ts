// Which words to show. Pure: no clock, no database, no React. One live option per tone per theme (founder rule, 23 Dec 2026).
import type { Release, ThemeCopy, ThemeSlot, Tone, ToneCopy, Vars } from './types';

export const TONES: readonly Tone[] = ['playful', 'friendly', 'professional'];
export const asTone = (t: unknown): Tone => (TONES as readonly unknown[]).includes(t) ? t as Tone : 'playful';

export function fill(text: string, vars: Vars = {}): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')).replace(/ {2,}/g, ' ').trim();
}

// The founders' pick, or option 1 when nothing valid was picked.
export function liveOption(options: readonly string[] | undefined, key: string, release: Release): string {
  if (!options?.length) return '';
  const n = release.choices[key];
  return options[Number.isInteger(n) && n >= 1 && n <= options.length ? n - 1 : 0];
}
export const themeKey = (slot: string, themeId: string, tone: Tone) => `theme|${slot}|${themeId}|${tone}`;
export const toneKey = (slot: string, tone: Tone) => `tone|${slot}|${tone}`;

export function toneText(copy: ToneCopy, slot: string, tone: unknown, release: Release, vars?: Vars): string {
  const t = asTone(tone);
  return fill(liveOption(copy[slot]?.[t], toneKey(slot, t), release), vars);
}

// Theme words; a theme with no words of its own (a subject V6 does not draw yet) uses the "any" set.
export function themeText(sets: ThemeCopy, slot: ThemeSlot, themeId: string, tone: unknown, release: Release, vars?: Vars): string {
  const t = asTone(tone), id = sets[themeId]?.[t]?.[slot]?.length ? themeId : 'any';
  return fill(liveOption(sets[id]?.[t]?.[slot], themeKey(slot, id, t), release), vars);
}

// A release that came over the network is untrusted: keep only well-formed picks.
export function parseRelease(raw: unknown): Release | null {
  const r = raw as { version?: unknown; choices?: unknown } | null;
  if (!r || typeof r !== 'object' || !Number.isInteger(r.version) || (r.version as number) < 1) return null;
  if (!r.choices || typeof r.choices !== 'object' || Array.isArray(r.choices)) return null;
  const choices: Record<string, number> = {};
  for (const [k, n] of Object.entries(r.choices)) if (/^(theme\|[\w.]+\|[\w.-]+|tone\|[\w.]+)\|(playful|friendly|professional)$/.test(k) && Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 9) choices[k] = n as number;
  return { version: r.version as number, choices };
}
