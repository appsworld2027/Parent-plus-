// V7 workshops and camps with an optional kit fee (S-42, CP-J7/J8, W5-T4/T5). Pure rules. Money is whole paise.
// Fee and kit are SEPARATE invoice lines. Cancelling tells each enrolled family in the app only (content-free record from src/contracts)
// and lists a refund to REVIEW for the coach: a refund is never automatic.
import { createDeliveryRecord, type UpdateDeliveryRecord } from '../contracts';
export type Enrolment = { childId: string; kit: boolean };
export type Workshop = { id: string; title: string; startsOn: string; endsOn: string; capacity: number; feePaise: number; kitFeePaise: number; status: 'open' | 'cancelled'; enrolments: Enrolment[] };
export type InvoiceLine = { label: string; paise: number };
const MAX_PAISE = 100_000_000_000;
const realDate = (d: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const y = Number(d.slice(0, 4));
  if (y < 2000 || y > 2100) return false;
  const ms = Date.parse(`${d}T12:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === d;
};
const money = (n: number, what: string) => { if (!Number.isInteger(n) || n < 0 || n > MAX_PAISE) throw new Error(`${what} must be a whole number of paise, zero or more.`); };
export function createWorkshop(i: Omit<Workshop, 'status' | 'enrolments'>): Workshop {
  const title = i.title.trim(), startsOn = i.startsOn.trim(), endsOn = i.endsOn.trim();
  if (!title) throw new Error('Give the workshop a title.');
  if (title.length > 120) throw new Error('Workshop title must be 120 characters or fewer.');
  if (!Number.isInteger(i.capacity) || i.capacity < 1) throw new Error('Capacity must be at least 1.');
  if (i.capacity > 500) throw new Error('Capacity cannot be more than 500.');
  money(i.feePaise, 'Fee'); money(i.kitFeePaise, 'Kit fee');
  if (!realDate(startsOn) || !realDate(endsOn)) throw new Error('Enter valid start and end dates as YYYY-MM-DD.');
  if (endsOn < startsOn) throw new Error('The workshop must end on or after the day it starts.');
  return { ...i, title, startsOn, endsOn, status: 'open', enrolments: [] };
}
export function enrol(w: Workshop, e: Enrolment): Workshop {
  if (w.status === 'cancelled') throw new Error('This workshop is cancelled.');
  if (w.enrolments.some(x => x.childId === e.childId)) throw new Error('This child is already enrolled.');
  if (w.enrolments.length >= w.capacity) throw new Error('This workshop is full.');
  return { ...w, enrolments: [...w.enrolments, { childId: e.childId, kit: e.kit && w.kitFeePaise > 0 }] };
}
export function invoiceLines(w: Workshop, childId: string): InvoiceLine[] {
  const e = w.enrolments.find(x => x.childId === childId); if (!e) return [];
  return [{ label: `${w.title}: fee`, paise: w.feePaise }, ...(e.kit ? [{ label: `${w.title}: kit`, paise: w.kitFeePaise }] : [])];
}
export const totalDue = (lines: InvoiceLine[]): number => lines.reduce((a, l) => a + l.paise, 0);
export function cancelWorkshop(w: Workshop, coachId: string, at: string): { workshop: Workshop; notices: UpdateDeliveryRecord[]; refunds: { childId: string; paise: number; status: 'review' }[] } {
  if (w.status === 'cancelled') throw new Error('This workshop is already cancelled.');
  const notices = w.enrolments.map(e => createDeliveryRecord({ id: `${w.id}:${e.childId}:cancel`, updateId: `${w.id}:cancel`, childId: e.childId, coachId, kind: 'announcement' }, at));
  const refunds = w.enrolments.map(e => ({ childId: e.childId, paise: totalDue(invoiceLines(w, e.childId)), status: 'review' as const })).filter(r => r.paise > 0);
  return { workshop: { ...w, status: 'cancelled' }, notices, refunds };
}
