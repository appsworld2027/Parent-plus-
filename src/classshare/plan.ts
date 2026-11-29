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
const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const whole = (text: string, word: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(word)}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
// `allowed` = words that are fine even if they match a name part (the academy and class name).
export function validateUpdate(text: string, childNames: string[], allowed: string[] = []): string | null {
  if (!text.trim()) return 'Write the class update first.';
  if (text.length > MAX_UPDATE) return `Use up to ${MAX_UPDATE} characters.`;
  const ok = new Set(allowed.flatMap(a => a.toLowerCase().split(/\s+/)));
  const parts = new Map<string, number>();
  for (const n of childNames) for (const p of new Set(n.toLowerCase().split(/\s+/))) parts.set(p, (parts.get(p) ?? 0) + 1);
  for (const n of childNames) {
    const name = n.trim();
    if (name.length >= 2 && whole(text, name)) return 'This update seems to name a child. Remove the name; group updates must not carry one child\'s details.';
    for (const p of name.split(/\s+/)) if ([...p].length >= 4 && parts.get(p.toLowerCase()) === 1 && !ok.has(p.toLowerCase()) && whole(text, p))
      return 'This update seems to name a child. Remove the name; group updates must not carry one child\'s details.';
  }
  return null;
}
export function shareLink(text: string): string | null {
  if (!text.trim() || text.length > MAX_UPDATE) return null;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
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
