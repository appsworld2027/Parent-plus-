// Coach-unwell notice (UN-01..06). Pure: picks the classes and writes one family notice per batch. Sending and cancelling use the existing paths.
import { exact, shipped } from '../library';
import type { ClassSession } from './model';
import { localParts } from './model';
import type { Children, Notice } from './scheduleNotice';
export const UNWELL_NOTE_LIMIT = 200;
export type UnwellPlan = { sessions: ClassSession[]; notices: Notice[]; empty: string };
const dayLabel = (iso: string, tz: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz });
import { noHealthDetail, zoneToSay } from './scheduleNotice';
export { noHealthDetail };
export function unwellPlan(sessions: ClassSession[], date: string, batchNames: Record<string, string>, tz: string, now: Date, note = '', children: Children = []): UnwellPlan {
  const picked = sessions.filter(s => s.status === 'scheduled' && s.attendance_revision === 0 && Date.parse(s.starts_at) > now.getTime() && localParts(s.starts_at, tz).date === date)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  if (!picked.length) return { sessions: [], notices: [], empty: 'No classes left to cancel today.' };
  const extra = noHealthDetail(note.trim().slice(0, UNWELL_NOTE_LIMIT)), tail = extra ? ` ${extra}` : '';
  const byBatch = new Map<string, ClassSession[]>();
  for (const s of picked) byBatch.set(s.batch_id, [...(byBatch.get(s.batch_id) ?? []), s]);
  const notices = [...byBatch].map(([batchId, list]) => ({ batchId,
    message: exact(shipped, 'classes.notice-coach-unwell', { name: batchNames[batchId] ?? 'the class', when: dayLabel(list[0].starts_at, tz), times: `${list.map(s => localParts(s.starts_at, tz).time).join(', ')}${zoneToSay(tz, children)}`, note: tail }) }));
  return { sessions: picked, notices, empty: '' };
}

// W2-T8 (DEBT-07): one stable key per (batch, day, text). The server sends once per key, so a retry after a lost answer cannot tell families twice.
export function noticeKey(batchId: string, date: string, message: string): string {
  const input = `${batchId}|${date}|${message}`; const seeds = [0x811c9dc5, 0x01000193, 0x9e3779b1, 0x85ebca6b]; const h: number[] = [];
  for (const seed of seeds) { let x = seed >>> 0; for (let i = 0; i < input.length; i++) { x ^= input.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; x ^= x >>> 13; } h.push(x >>> 0); }
  const hex = h.map(n => n.toString(16).padStart(8, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
