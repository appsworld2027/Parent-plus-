// Which words to show. Pure: no clock, no database, no React. For one place, theme and tone there is exactly one live line (founder rule,
// 23 Dec 2026): the founders' published wording, or the wording shipped with the app when none has been published or loaded.
import type { Release, ThemeCopy, ThemeSlot, Tone, ToneCopy, Vars } from './types';

export const TONES: readonly Tone[] = ['playful', 'friendly', 'professional'];
export const asTone = (t: unknown): Tone => (TONES as readonly unknown[]).includes(t) ? t as Tone : 'playful';

export function fill(text: string, vars: Vars = {}): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')).replace(/ {2,}/g, ' ').trim();
}
export const appId = (key: string) => `app|${key}`;
export const toneId = (slot: string, tone: Tone) => `tone|${slot}|${tone}`;
export const themeId = (slot: string, theme: string, tone: Tone) => `theme|${slot}|${theme}|${tone}`;
export const live = (release: Release | null, id: string, shipped: string | undefined): string => release?.copy[id] ?? shipped ?? '';

export function toneText(copy: ToneCopy, slot: string, tone: unknown, release: Release | null, vars?: Vars): string {
  const t = asTone(tone);
  return fill(live(release, toneId(slot, t), copy[slot]?.[t]?.[0]), vars);
}
/** A subject reads "Martial arts" on its own and "martial arts" inside a sentence; a language keeps its capital. */
const LANGUAGES = /^(English|Hindi)$/;
/** The same for the coach's own short lines, which name the subject as it is written: a subject with a language in it is a name ("Your Spoken English classes"). */
export const subjectInLine = (name: string): string => (name.split(' ').some(w => LANGUAGES.test(w)) ? name : name.toLowerCase());
const inSentence = (text: string, name: string) => text.replace(/\{subject\}/g, (_, at: number) => (/(^|[.!?])\s*$/.test(text.slice(0, at)) ? name : name.split(' ').map(w => (LANGUAGES.test(w) ? w : w.toLowerCase())).join(' ')));
// Theme words; a theme with no words of its own (a subject V6 does not draw yet) uses the "any" set.
export function themeText(sets: ThemeCopy, slot: ThemeSlot, theme: string, tone: unknown, release: Release | null, vars?: Vars): string {
  const t = asTone(tone), id = sets[theme]?.[t]?.[slot]?.length ? theme : 'any';
  const text = live(release, themeId(slot, id, t), sets[id]?.[t]?.[slot]?.[0]);
  return fill(id === 'any' && vars?.subject ? inSentence(text, String(vars.subject)) : text, vars);
}

const hasWords = (v: string) => /[\p{L}\p{N}]/u.test(v.replace(/\{[^{}]*\}|\p{Default_Ignorable_Code_Point}/gu, ''));   // a placeholder alone could show blank
// A release that came over the network is untrusted: keep only well-formed lines.
export function parseRelease(raw: unknown): Release | null {
  const r = raw as { version?: unknown; copy?: unknown } | null;
  if (!r || typeof r !== 'object' || !Number.isInteger(r.version) || (r.version as number) < 1) return null;
  if (!r.copy || typeof r.copy !== 'object' || Array.isArray(r.copy)) return null;
  const copy: Record<string, string> = Object.create(null);
  for (const [k, v] of Object.entries(r.copy)) if (/^(app|tone|theme)\|[\w.|-]+$/.test(k) && typeof v === 'string' && hasWords(v) && v.length <= 400) copy[k] = v;
  return { version: r.version as number, copy };
}
