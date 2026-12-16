// 1.09: pack headlines in the coach's language. English is the default and the fallback (never blank). A pair is translated only
// when listed below. NEEDS NATIVE REVIEW: the Hindi pairs here are new and unreviewed (listed in NEEDS_NATIVE_REVIEW, strings.ts).
import type { Language } from './strings';
import { resolveLanguage } from './strings';

const HI_HEADLINES: ReadonlyMap<string, [string, string]> = new Map([
  ['Little steps.|Big progress.', ['छोटे कदम।', 'बड़ी प्रगति।']],   // headline.general.1, NEEDS NATIVE REVIEW
  ['Every class.|A little step.', ['हर कक्षा।', 'एक छोटा कदम।']],   // headline.general.2, NEEDS NATIVE REVIEW
]);

export function packHeadline(line: readonly [string, string], language: Language | undefined): [string, string] {
  const fallback: [string, string] = [line[0], line[1]];
  if (resolveLanguage(language) !== 'hi') return fallback;
  const hi = HI_HEADLINES.get(`${line[0]}|${line[1]}`);
  return hi ? [hi[0], hi[1]] : fallback;
}
