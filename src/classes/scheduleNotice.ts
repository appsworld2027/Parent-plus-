import type { ClassDraft, ClassSession } from './model';
import { localParts } from './model';
import { exact, shipped, type Words } from '../library';
import { YOUR_CLASS, childNamesOf, namesIn } from '../shared/childNames';
import { zoneName } from '../shared/zoneName';

/** `key`: this one notice, so a retry never tells families twice and the same words later are a new message. `reached`: how many children's parents have it, once sent.
 *  `sessions`: the classes it is about, as they are now; they count as told with it (tell.ts). `fresh`: their time was changed here just now. */
export type Notice = { batchId: string; message: string; key?: string; reached?: number | null; sessions?: Pick<ClassSession, 'id' | 'status' | 'starts_at'>[]; fresh?: boolean };
export const NOTE_LIMIT = 200;
const day = (iso: string, tz: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz });
/** "Mon 30 Nov at 4 PM": hours as V6 writes them, for the coach and for families. */
export function classWhen(iso: string, tz: string): string {
  const [h, m] = localParts(iso, tz).time.split(':');
  return `${day(iso, tz)} at ${Number(h) % 12 || 12}${m === '00' ? '' : `:${m}`} ${Number(h) < 12 ? 'AM' : 'PM'}`;
}
/** The same with whose time it is: families may live elsewhere (QA-DEF-14019). Left out where a child is called like it ("India"): the message goes to every family, and with that word it could not be sent at all (V6-R-26). */
export const familiesWhen = (iso: string, tz: string, children: Children = []): string => classWhen(iso, tz) + zoneToSay(tz, children);
export function zoneToSay(tz: string, children: Children): string { const zone = zoneName(tz), found = namesIn(zone, childNamesOf(children)); return found.certain || found.ask.length ? '' : ` ${zone}`; }
export type Children = Parameters<typeof childNamesOf>[0];
// S-33: families never get a health reason. A note that mentions health is left out of every family notice (denylist; the coach is also told not to type one).
const HEALTH_WORDS = /unwell|\bill\b|illness|sick|fever|health|doctor|hospital|medic|covid|\bcold\b|cough|injur|surgery|\bpain\b|flu\b|migraine|headache|stomach|\bbug\b|dengue|malaria|typhoid|virus|infect|feeling|not well|\bwell\b|sprain|ankle|fractur|bleed|nausea|vomit|diarrh|asthma|allerg|rest(ing)?\b|recover|diagnos|operat|pregnan|\bbaby\b|funeral|bereave|\bdeath\b|\bdied\b|emergency/i;
export function noHealthDetail(note: string): string { return HEALTH_WORDS.test(note) ? '' : note; }
const tail = (note: string) => { const n = noHealthDetail(note.trim().slice(0, NOTE_LIMIT)); return n ? ` ${n}` : ''; };
// Only classes that have not started are worth telling families about (SN-08).
export const upcoming = (iso: string, now: Date) => Date.parse(iso) > now.getTime();

// `t`: the V6 screen's own words, so the coach approves the wording families get.
// One family notice per schedule change the coach makes (SN-01..07). New classes and edits that change nothing a family needs send nothing.
export function changeNotice(before: ClassSession | undefined, after: ClassDraft, batchName: string, startsAt: string, tz: string, now: Date, note = '', t: Words = shipped, children: Children = []): Notice | null {
  const when = (iso: string) => familiesWhen(iso, tz, children);
  if (!before || !upcoming(before.starts_at, now) && !upcoming(startsAt, now)) return null;
  if (before.status === 'scheduled' && after.status === 'cancelled') return { batchId: before.batch_id, message: exact(t, 'classes.notice-cancelled', { name: batchName, when: when(before.starts_at) }) + tail(note) };
  if (before.status === 'cancelled' && after.status === 'scheduled') return { batchId: before.batch_id, message: exact(t, 'classes.notice-back-on', { name: batchName, when: when(startsAt) }) };
  if (before.status === 'scheduled' && after.status === 'scheduled' && Date.parse(before.starts_at) !== Date.parse(startsAt))
    return { batchId: before.batch_id, message: exact(t, 'classes.notice-moved', { name: batchName, from: classWhen(before.starts_at, tz), to: when(startsAt) }) + tail(note) };
  return null;
}
// A holiday sends one notice per affected batch, not one per class.
export function holidayNotices(sessions: ClassSession[], names: Record<string, string>, tz: string, now: Date, note = ''): Notice[] {
  const byBatch = new Map<string, ClassSession[]>();
  for (const s of sessions.filter(x => upcoming(x.starts_at, now))) byBatch.set(s.batch_id, [...(byBatch.get(s.batch_id) ?? []), s]);
  return [...byBatch].map(([batchId, list]) => {
    const days = [...new Set(list.map(s => day(s.starts_at, tz)))].join(', ');
    const named = names[batchId] && names[batchId] !== YOUR_CLASS;
    return { batchId, message: exact(shipped, named ? 'classes.notice-holiday-for' : 'classes.notice-holiday', { name: names[batchId], days }) + tail(note) };
  });
}
export const noticeSummary = (sent: number, failed: number) => failed ? `${failed} family ${failed === 1 ? 'notice' : 'notices'} could not be sent.` : sent ? `Families of ${sent} ${sent === 1 ? 'batch' : 'batches'} notified.` : '';
