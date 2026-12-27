// One guard over every string an asset may print (MODULE-CONTRACTS 5.2; AGENTS.md A8). The snapshot is already validated
// at publish; this is defence in depth with the SAME shared validator as the page (src/coachpage/validate.ts, W3.0 #450, QA #463
// M1): lookalike, accented, zero-width and full-width learner names; contact details; street addresses and PIN codes; claims and
// counts of students; a phone number split across two fields. If anything fails, nothing is rendered.
import { crossFieldContact, foldText, learnerTokens as tokensFor, validateCoachName, validatePublic } from '../coachpage';
import type { AssetSnapshot } from './types';

const FIELDS: (keyof AssetSnapshot)[] = ['coachName', 'title', 'activity', 'area', 'ageGroup', 'about', 'timings', 'groupName', 'feeText', 'roadmapThemes', 'bring', 'howClassesRun', 'gains', 'glance'];
// 9.03 (assets only): no member counts. The shared validator catches "200+ happy students" but not a bare "25 students"; this
// one extra rule runs on the shared foldText (lookalike and non-Latin digits) plus number words up to twenty.
const MEMBER_COUNT = /\b[0-9]+\s*(members?|students?|children|kids|learners?|families|parents|joined)\b/;
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'hundred'];
const WORDS = new RegExp(`\\b(${NUMBER_WORDS.join('|')})\\b`, 'g');
const countsMembers = (t: string) => MEMBER_COUNT.test(foldText(t).toLowerCase().replace(WORDS, '1'));
const textsOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : typeof v === 'string' ? [v] : []);
const bad = (t: string, ctx: { learnerTokens: string[]; learnerNames: string[]; coachIdentity: string }) => !!validatePublic(t, ctx) || countsMembers(t);

// The first unsafe field, or null when every public field is safe to print. `roster` = the coach's learner names.
export function unsafeField(snap: AssetSnapshot, roster: string[]): keyof AssetSnapshot | null {
  const ctx = { learnerTokens: tokensFor(roster), learnerNames: roster, coachIdentity: '' };
  if (validateCoachName(snap.coachName, roster, snap.ownName ?? '') || countsMembers(snap.coachName)) return 'coachName';
  if (snap.by && (validateCoachName(snap.by, roster, snap.ownName ?? '') || countsMembers(snap.by))) return 'by';
  for (const f of FIELDS) if (f !== 'coachName' && textsOf(snap[f]).some(t => bad(t, ctx))) return f;
  const split = crossFieldContact(Object.fromEntries(FIELDS.map(f => [f, textsOf(snap[f]).join(' · ')])));
  return split.length ? FIELDS.find(f => split.includes(f)) ?? null : null;
}

// The same check for any named set of extra texts (brochure edits, 9.05).
export function unsafeText<K extends string>(texts: Partial<Record<K, string>>, roster: string[]): K | null {
  const ctx = { learnerTokens: tokensFor(roster), learnerNames: roster, coachIdentity: '' };
  for (const [k, v] of Object.entries(texts) as [K, string | undefined][]) if (v && bad(v, ctx)) return k;
  const split = crossFieldContact(Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, String(v ?? '')])));
  return (split[0] as K | undefined) ?? null;
}

/** For a snapshot whose `about`, `gains` and `glance` are the library's own lines: one that holds a word that is also a child's name ("Rhythm", "confidence", "min") is left out, so it stops no file. The guard above still judges the rest. */
export function withoutNamed(snap: AssetSnapshot, roster: string[]): AssetSnapshot {
  const fits = (t: string) => !unsafeText({ t }, roster); return { ...snap, about: fits(snap.about) ? snap.about : '', ...(snap.gains && { gains: snap.gains.filter(fits) }), ...(snap.glance && { glance: fits(snap.glance) ? snap.glance : '' }) };
}

export const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
