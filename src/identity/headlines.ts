// 1.09: pack headlines in the coach's language. English is the default and the fallback (never blank). A pair is translated only
// when listed in headlinesHi.ts. NEEDS NATIVE REVIEW: every Hindi pair there is a machine draft (keys listed in NEEDS_NATIVE_REVIEW).
import type { Language } from './strings';
import { resolveLanguage } from './strings';
import { HEADLINES_HI } from './headlinesHi';

const HI_HEADLINES: ReadonlyMap<string, [string, string]> = new Map(
  Object.values(HEADLINES_HI).flatMap(rows => rows.map(([en, hi]) => [`${en[0]}|${en[1]}`, [hi[0], hi[1]] as [string, string]] as const)));

export function packHeadline(line: readonly [string, string], language: Language | undefined): [string, string] {
  const fallback: [string, string] = [line[0], line[1]];
  if (resolveLanguage(language) !== 'hi') return fallback;
  const hi = HI_HEADLINES.get(`${line[0]}|${line[1]}`);
  return hi ? [hi[0], hi[1]] : fallback;
}
