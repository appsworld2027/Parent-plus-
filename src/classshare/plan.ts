import { pickSpotlight, type SpotlightRow } from '../today/spotlight';
import type { Marks } from '../classes/model';

// One-minute class close and share kit (Coach Plus slice C). Pure rules: no storage, no network.
export const MAX_UPDATE = 500, MAX_NOTICE = 3;
export const QUICK_TAPS = [
  { id: 'joined', label: 'Joined in', text: 'Joined in today.' },
  { id: 'new', label: 'Tried something new', text: 'Tried something new.' },
  { id: 'friend', label: 'Helped a friend', text: 'Helped a friend.' },
  { id: 'focus', label: 'Focused well', text: 'Focused well.' },
  { id: 'help', label: 'Needed a little help', text: 'Needed a little help.' },
] as const;
export type ClassFacts = { academy: string; className: string; date: string; presentCount: number; topic: string };

export function tapNote(ids: string[]): string {
  const seen = new Set(ids);
  return QUICK_TAPS.filter(t => seen.has(t.id)).map(t => t.text).join(' ');
}
// Spotlight rule (never-noted first, then longest since last note), limited to children the coach saved present or late.
export function noticeCandidates(roster: { id: string; name: string }[], marks: Marks, lastNotes: Map<string, string>, timezone: string, now: Date = new Date()): SpotlightRow[] {
  const here = roster.filter(r => marks[r.id] === 'present' || marks[r.id] === 'late').map(r => ({ ...r, classes: [] as string[] }));
  if (!here.length) return [];
  return pickSpotlight(here, lastNotes, timezone, now, MAX_NOTICE).rows;
}
export function templateUpdate(f: ClassFacts): string {
  const count = f.presentCount === 1 ? '1 child' : `${f.presentCount} children`;
  const topic = f.topic.trim() ? ` Today ${f.topic.trim().replace(/\.$/, '')}.` : '';
  return `${f.academy} · ${f.className} (${f.date}). ${count} joined today.${topic} See you next class!`.slice(0, MAX_UPDATE);
}
// Compare in a normal form: accents and combining marks removed, case folded, hyphens/apostrophes as spaces.
const norm = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-'\u2019._]/g, ' ').replace(/\s+/g, ' ').trim();
const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const whole = (text: string, word: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(word)}($|[^\\p{L}\\p{N}])`, 'u').test(text);
// QA-DEF-3602: an unfilled template value ("{item}") or a phone number never goes out in a group update.
export const TEMPLATE_GAP = 'Fill in the missing template value (the part in curly brackets) before you share.';
export const UPDATE_PHONE = 'Remove phone numbers from the class update. Families reach you in the app.';
// Same rule as support cases and the server (P102 #353): Indian mobile shape only (+91/91/0, 10 digits from 6-9 as 10, 5+5, 3+3+4,
// 4+3+3 or single spaced digits); full-width, Devanagari, Bengali and Tamil digits count. Dates, amounts and number lists pass.
const PHONE_SHAPE = /(^|[^0-9])(\+?91[ -]?|0[ -]?)?([6-9][0-9]{9}|[6-9][0-9]{4}[ -][0-9]{5}|[6-9][0-9]{2}[ -][0-9]{3}[ -][0-9]{4}|[6-9][0-9]{3}[ -][0-9]{3}[ -][0-9]{3}|[6-9]( [0-9]){9})([^0-9]|$)/;
const asciiDigits = (t: string) => [...t].map(ch => { const cp = ch.codePointAt(0)!; for (const z of [0xFF10, 0x0966, 0x09E6, 0x0BE6]) if (cp >= z && cp <= z + 9) return String(cp - z); return ch; }).join('');
const hasPhone = (t: string) => PHONE_SHAPE.test(asciiDigits(t));
const BLOCKED = 'This update seems to name a child. Remove the name; group updates must not carry one child\'s details.';
// `childNames` = every child in the academy. `allowed` = the exact academy and class names: those phrases are removed before
// checking, so they never exempt a child who happens to share a word with them.
export function validateUpdate(text: string, childNames: string[], allowed: string[] = []): string | null {
  if (!text.trim()) return 'Write the class update first.';
  if (text.length > MAX_UPDATE) return `Use up to ${MAX_UPDATE} characters.`;
  if (/\{[^{}]*\}/.test(text)) return TEMPLATE_GAP;
  if (hasPhone(text)) return UPDATE_PHONE;
  let checked = norm(text);
  for (const phrase of allowed.map(norm).filter(Boolean).sort((x, y) => y.length - x.length)) checked = checked.replace(new RegExp(`(^|[^\\p{L}\\p{N}])${esc(phrase)}(?=$|[^\\p{L}\\p{N}])`, 'gu'), '$1 ');
  for (const n of childNames) {
    const name = norm(n);
    if (name.length >= 2 && whole(checked, name)) return BLOCKED;
    for (const part of name.split(' ')) if ([...part].length >= 2 && whole(checked, part)) return BLOCKED;
  }
  return null;
}
export function observationIdFor(ids: Map<string, { id: string; note: string }>, student: string, note: string, make: () => string): string {
  const known = ids.get(student);
  if (known && known.note === note) return known.id;
  const id = make(); ids.set(student, { id, note }); return id;
}
export type UpdateDrafter = (facts: ClassFacts) => Promise<string>;
export const templateDrafter: UpdateDrafter = async facts => templateUpdate(facts);
// AI/template only drafts: any failure or empty answer leaves an empty box for the coach's own words.
export async function draftUpdate(facts: ClassFacts, drafter: UpdateDrafter, _names: string[] = []): Promise<{ text: string; source: 'draft' | 'manual'; message: string }> {
  try {
    const text = (await drafter(facts)).trim();
    if (text) return { text: text.slice(0, MAX_UPDATE), source: 'draft', message: '' };
  } catch { /* fall through to the manual path */ }
  return { text: '', source: 'manual', message: 'Drafting did not work. Type your own update below; nothing is lost.' };
}
export type TapRow = { student: string; observation: string; taps: string[] };
// Sequential, per child. A child without taps creates nothing. Failures are returned so only they are retried.
export async function saveTapNotes(rows: TapRow[], save: (observation: string, student: string, note: string) => Promise<void>): Promise<{ saved: string[]; failed: string[] }> {
  const saved: string[] = [], failed: string[] = [];
  for (const row of rows) {
    const note = tapNote(row.taps); if (!note) continue;
    try { await save(row.observation, row.student, note); saved.push(row.student); } catch { failed.push(row.student); }
  }
  return { saved, failed };
}
