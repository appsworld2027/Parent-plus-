// Coach-shared page rules (contract docs/product/coach-plus-coach-page/ACCEPTANCE.md, CP-01..14).
import { PUBLIC_TEXT_MESSAGES, crossFieldContact, learnerTokens, validatePublic } from './validate';
// Separate from the private C1.3 listing. Off by default, unlisted token link, area only, no children. The database enforces the same limits.
export type PageValues = { activity: string; about: string; age_group: string; area: string; price_note: string };
export type PageStatus = 'off' | 'shared';
export type PageState = { status: PageStatus; token: string | null; values: PageValues; owner_name?: string };
export type PublicPage = { coach_name: string } & PageValues;
export const PAGE_FIELDS: { key: keyof PageValues; label: string; hint: string; multiline?: boolean }[] = [
  { key: 'activity', label: 'Activity', hint: 'What you teach, in general words, for example Clay modelling' },
  { key: 'about', label: 'About your classes', hint: 'Who the classes are for and how you teach, 20 to 600 characters', multiline: true },
  { key: 'age_group', label: 'Age group', hint: 'For example 4 to 7' },
  { key: 'area', label: 'Area or city', hint: 'Area or city only, not a street address' },
  { key: 'price_note', label: 'Price note', hint: 'Optional, for example Fictional 1500 per month' },
];
const limits: Record<keyof PageValues, [number, number]> = { activity: [1, 60], about: [20, 600], age_group: [1, 60], area: [2, 80], price_note: [0, 120] };
export const emptyValues = (): PageValues => ({ activity: '', about: '', age_group: '', area: '', price_note: '' });
export const emptyPage = (): PageState => ({ status: 'off', token: null, values: emptyValues() });
const ADDRESS = /\d|\b(flats?|houses?|plots?|doors?|streets?|st|roads?|rd|lanes?|apartments?|apt|cross|floors?|blocks?|sector|avenues?|ave|villas?|towers?|colony|society|residency|marg|my home|my house|my place)\b/i;
// Free-text fields: a street address, a phone number or an email must not appear anywhere on the page. Scenario N3: 9 digits are not a phone number; 10 or more are.
const CONTACT = /@|\+\s?\d{7,}|\d(?:[\s\-./()]{0,6}\d){9,}|\b(?:flat|house|plot|door)\s*(?:no\.?|number)?\s*\d|\b\d+[a-z]?,?\s+(?:[\p{L}.]+\s+){0,3}(?:roads?|rd|streets?|st|lanes?|avenues?|marg)\b/iu;
// Digits from any script count as digits (a Devanagari phone number is still a phone number). Spelled-out numbers are NOT detected.
const WEB = /https?:|www\.|\b(?:wa|t)\.me\b|\b[\w-]+\.(?:com|in|me|net|org|io|co)\b|\[at\]|\(at\)|\b\S+\s+at\s+\S+\s+dot\s+(?:com|in|net|org|co)\b/i;
// Separators between digits may be anything that is not a letter (comma, dot, middle dot, underscore, x), so ten digits split up still count.
const SPLIT = /\d(?:[^\p{L}\d]|_|x){0,6}\d(?:(?:[^\p{L}\d]|_|x){0,6}\d){8,}/iu;
export const looksLikeContact = (text: string) => { const t = text.replace(/\p{Cf}/gu, '').replace(/\p{N}/gu, '0'); return CONTACT.test(t) || SPLIT.test(t) || WEB.test(t); };
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function namesChild(text: string, children: string[]) {
  const t = text.toLowerCase();
  return children.some(full => [full.trim(), ...full.trim().split(/\s+/).filter(p => p.length >= 2)].filter(Boolean)
    .some(n => new RegExp(`(^|[^\\p{L}\\p{N}])${escape(n.toLowerCase())}($|[^\\p{L}\\p{N}])`, 'u').test(t)));
}
export function validatePage(v: PageValues, childNames: string[]): Partial<Record<keyof PageValues, string>> {
  const errors: Partial<Record<keyof PageValues, string>> = {};
  for (const f of PAGE_FIELDS) {
    const text = v[f.key].trim(), [min, max] = limits[f.key];
    if (text.length < min || text.length > max) errors[f.key] = min === 0 ? `Keep ${f.label.toLowerCase()} to ${max} characters.` : `${f.label}: enter ${min} to ${max} characters.`;
    else if (f.key === 'area' && ADDRESS.test(text)) errors.area = 'Use your area or city only, not a street address.';
    else if (f.key !== 'area' && looksLikeContact(text)) errors[f.key] = 'Do not put an address, phone number or email on this page. Web links are not allowed either. Write ages and times in words, for example "ages 3 to 5".';
    else if (namesChild(text, childNames)) errors[f.key] = 'Do not name children on this page.';
    // W3.0: the same rules as the server publish check; a child's name keeps the V4 wording of this form.
    else { const e = validatePublic(text, { learnerTokens: learnerTokens(childNames), coachIdentity: '' }); if (e) errors[f.key] = e.kind === 'child' ? 'Do not name children on this page.' : e.message; }
  }
  for (const k of crossFieldContact(v)) if (!errors[k as keyof PageValues]) errors[k as keyof PageValues] = PUBLIC_TEXT_MESSAGES.contact; // a phone number cut across two fields
  return errors;
}
export function publishBlockers(profile: 'draft' | 'pending' | 'verified' | 'rejected', v: PageValues, childNames: string[], saved: boolean): string[] {
  const out: string[] = [];
  if (profile !== 'verified') out.push('Get verified first');
  if (Object.keys(validatePage(v, childNames)).length) out.push('complete the page');
  else if (!saved) out.push('save your changes');
  return out;
}
// What anyone with the link may see. A fixed whitelist: nothing else from the coach, roster or academy can pass through.
export function publicView(p: PageState): PublicPage | null {
  if (p.status !== 'shared' || !p.token) return null;
  const { activity, about, age_group, area, price_note } = p.values;
  return { coach_name: p.owner_name ?? '', activity, about, age_group, area, price_note };
}
export const shareMessage = (coach: string, activity: string, url: string) => `${coach ? `${coach} · ` : ''}${activity}: details for parents are here: ${url}`;
