// ONB W3b (A11): pure helpers for the Step 3 Launchpad. No I/O, no clock.
import { EXPERTISE_OPTIONS } from './profile';
import { OTHER_SUBJECT } from './role';
import { v6SubjectLabel } from './v6Subjects';

export const MAX_LAUNCHPAD_STUDENTS = 12;
export const PLACEHOLDER_SUBJECT = 'Phonetics'; // fictional example, used only when the coach has no subject yet
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // chips run Monday first

/** Day numbers (0 = Sunday) as short names, Monday first, no duplicates, bad values dropped. */
export function dayLabels(days: readonly number[]): string[] {
  const want = new Set(days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6));
  return WEEK_ORDER.filter(d => want.has(d)).map(d => DAY_NAMES[d]);
}
/** "Phonetics · Mon & Wed": the preview on the class card, built from the coach's own subject. */
export function classPreview(subject: string, days: readonly number[]): string {
  const names = dayLabels(days), s = subject.trim() || PLACEHOLDER_SUBJECT;
  const when = names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
  return when ? `${s} · ${when}` : s;
}
/** The coach's own subject word: the typed "Other" subject, else the first chosen subject's label, else ''. */
export function subjectLabel(expertise: readonly string[], otherSubject: string): string {
  const first = expertise[0];
  if (!first) return '';
  if (first === OTHER_SUBJECT) return otherSubject.trim();
  return EXPERTISE_OPTIONS.find(o => o.code === first)?.label ?? v6SubjectLabel(first) ?? '';
}
/** Initials for the three avatar previews on the students card (placeholders A B C when no name is known). */
export function previewInitials(names: readonly string[]): string[] {
  const out = names.map(n => n.trim().charAt(0).toUpperCase()).filter(Boolean).slice(0, 3);
  for (const f of ['A', 'B', 'C']) if (out.length < 3 && !out.includes(f)) out.push(f);
  return out.slice(0, 3);
}
/** One name per line. Same names are kept (two children can share a name). */
export function parseStudentNames(text: string): { names: string[]; error: string | null } {
  const names: string[] = [];
  for (const raw of text.split(/\n/)) {
    const n = raw.trim().replace(/\s+/g, ' ');
    if (!n) continue;
    if (n.length > 100) return { names: [], error: 'Each name must be 100 characters or fewer.' };
    names.push(n);
  }
  if (!names.length) return { names: [], error: 'Add at least one student.' };
  if (names.length > MAX_LAUNCHPAD_STUDENTS) return { names: [], error: `Add up to ${MAX_LAUNCHPAD_STUDENTS} students now; you can add more later.` };
  return { names, error: null };
}
/** The WhatsApp invite: the academy and the coach only. It never carries a child's name or any child content (A8). */
export function inviteMessage(academy: string, coach: string): string {
  const who = coach.trim() ? `${coach.trim()} invites you` : 'You are invited';
  return `${who} to join ${academy.trim() || 'our academy'} on Coach Plus, where class updates are shared. Reply here and I will send your invite.`;
}
/** A version-4 UUID for ids made on the device (stable across retries because the caller keeps the first one). Needs no native module. */
export function newUuid(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string; getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
