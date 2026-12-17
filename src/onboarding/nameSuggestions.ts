// FB16 UX onboarding: academy-name suggestions "<Most addressable name> + <Primary skill> + <Classes / Academy / Tuitions>". Pure, deterministic.
import { PACK_MANIFESTS } from '../curriculum';
import type { PackCode as AnyPackCode } from '../curriculum/types';

export const SUGGESTION_MAX = 5;
export const ACADEMY_NAME_MAX = 100;
const GIVEN_MAX = 30;
// Words never used in a suggested name (profanity kept to a short list; brands so a suggestion never implies an endorsement).
const BLOCKED = new Set(['fuck', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'sex', 'porn', 'google', 'apple', 'byju', 'byjus', 'unacademy', 'vedantu', 'cuemath', 'amazon', 'microsoft', 'meta', 'nike', 'adidas', 'disney', 'cult']);
// A friendlier second word for some skills ("Priya Art Tuitions").
const ALIAS: Partial<Record<AnyPackCode, string>> = { drawing: 'Art', maths: 'Maths', phonetics: 'Phonics', martial_arts: 'Martial Arts', handwriting: 'Handwriting', storytelling: 'Story' };

export function usableGivenName(raw: string): string {
  const first = raw.trim().split(/\s+/)[0] ?? '';
  const clean = first.replace(/[^\p{L}\p{M}'’-]/gu, '').slice(0, GIVEN_MAX);
  if (!clean || BLOCKED.has(clean.toLowerCase().replace(/['’-]/g, ''))) return '';
  return clean.charAt(0).toLocaleUpperCase() + clean.slice(1);
}
const possessive = (n: string) => (/s$/i.test(n) ? `${n}’` : `${n}’s`);

export function suggestAcademyNames(i: { callName?: string; fullName: string; expertise: string[] }): string[] {
  const code = i.expertise.find(c => Object.hasOwn(PACK_MANIFESTS, c) && c !== 'general') as AnyPackCode | undefined;
  if (!code) return [];
  const skill = PACK_MANIFESTS[code].label;
  const alias = ALIAS[code] ?? skill;
  const given = usableGivenName(i.callName?.trim() || '') || usableGivenName(i.fullName);
  const isTuition = /tuition/i.test(skill);
  const out = given
    ? [
        `${possessive(given)} ${skill} Classes`,
        `${given} ${skill} Academy`,
        isTuition ? `${given} Tuition Classes` : `${given} ${alias} Tuitions`,
        `${skill} with ${given}`,
        `${possessive(given)} ${skill} Studio`,
      ]
    : [`My ${skill} Classes`, `${skill} Academy`, `${skill} Classes`];
  const seen = new Set<string>();
  return out.filter(n => n.length <= ACADEMY_NAME_MAX && !seen.has(n.toLowerCase()) && !!seen.add(n.toLowerCase())).slice(0, SUGGESTION_MAX);
}
