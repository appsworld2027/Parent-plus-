// FB16 UX onboarding: academy-name suggestions "<Most addressable name> + <Primary skill> + <Classes / Academy / Tuitions>". Pure, deterministic.
import { PACK_MANIFESTS } from '../curriculum';
import type { PackCode as AnyPackCode } from '../curriculum/types';
import { OTHER_SUBJECT, OTHER_SUBJECT_MAX } from './role';

export const SUGGESTION_MAX = 5;
export const ACADEMY_NAME_MAX = 100;
const GIVEN_MAX = 30;
// Words never used in a suggested name (profanity kept to a short list; brands so a suggestion never implies an endorsement).
const BLOCKED = new Set(['fuck', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'sex', 'porn', 'google', 'apple', 'byju', 'byjus', 'unacademy', 'vedantu', 'cuemath', 'amazon', 'microsoft', 'meta', 'nike', 'adidas', 'disney', 'cult']);

export function usableGivenName(raw: string): string {
  const first = raw.trim().split(/\s+/)[0] ?? '';
  const clean = first.replace(/[^\p{L}\p{M}'’-]/gu, '').slice(0, GIVEN_MAX);
  if (!clean || BLOCKED.has(clean.toLowerCase().replace(/['’-]/g, ''))) return '';
  return clean.charAt(0).toLocaleUpperCase() + clean.slice(1);
}
const possessive = (n: string) => (/s$/i.test(n) ? `${n}’` : `${n}’s`);

// FB19 C08: names are built from every chosen subject, in the order chosen.
// 1 subject "<Name>'s <A> Academy"; 2 "<Name>'s <A> & <B> Academy"; 3 "<A>, <B> and <C> Academy" (no name, as the founder's example); 4 or more a generic name.
// The chip label is used as the subject word. A typed "Other" subject is cleaned (letters, digits, spaces) and skipped when blank or blocked.
export function cleanOtherSubject(raw: string | undefined): string {
  const t = (raw ?? '').replace(/[^\p{L}\p{M}\p{N} '’&-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, OTHER_SUBJECT_MAX);
  if (!t || t.split(/\s+/).some(w => BLOCKED.has(w.toLowerCase().replace(/['’-]/g, '')))) return '';
  return t.charAt(0).toLocaleUpperCase() + t.slice(1);
}
export function suggestAcademyNames(i: { fullName: string; expertise: string[]; otherSubject?: string }): string[] {
  const labels: string[] = [];
  for (const c of new Set(i.expertise)) {
    if (c === OTHER_SUBJECT) { const o = cleanOtherSubject(i.otherSubject); if (o) labels.push(o); }
    else if (Object.hasOwn(PACK_MANIFESTS, c) && c !== 'general') labels.push(PACK_MANIFESTS[c as AnyPackCode].label);
  }
  if (!labels.length) return [];
  const given = usableGivenName(i.fullName);
  const mine = given ? possessive(given) : 'My';
  const joined = labels.length === 1 ? labels[0] : labels.length === 2 ? `${labels[0]} & ${labels[1]}` : labels.length === 3 ? `${labels[0]}, ${labels[1]} and ${labels[2]}` : '';
  const out = !joined
    ? [`${mine} Coaching Classes`, `${mine} Academy`]
    : labels.length === 3
      ? [`${joined} Academy`, ...(given ? [`${mine} ${joined} Academy`, `${mine} ${joined} Classes`] : [`${joined} Classes`])]
      : given ? [`${mine} ${joined} Academy`, `${mine} ${joined} Classes`, `${joined} Academy`, `${joined} with ${given}`] : [`My ${joined} Classes`, `${joined} Academy`, `${joined} Classes`];
  const seen = new Set<string>();
  return out.filter(n => n.length <= ACADEMY_NAME_MAX && !seen.has(n.toLowerCase()) && !!seen.add(n.toLowerCase())).slice(0, SUGGESTION_MAX);
}
