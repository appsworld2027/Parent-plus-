// V7 S-42 service: the coach screen's calls to the workshop RPCs (candidate 202612051600). Money is whole paise; every answer is confirmed or the call fails closed.
import { staleCode } from '../auth/requestBudget';
type Db = { rpc: (name: string, args: Record<string, unknown>) => any };
export type WorkshopForm = { id: string; title: string; startsOn: string; endsOn: string; capacity: number; feeRupees: string; kitRupees: string };
export type EnrolResult = { invoice_id: string; total_paise: number; lines: { kind: 'fee' | 'kit'; amount_paise: number }[] };
export const formatRupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const MAX_PAISE = 100_000_000_000;
const RAW_DB = /violates .* constraint|relation "|schema cache|PGRST\d+|SQLSTATE|column "|invalid input syntax|out of range|permission denied|duplicate key|null value in column|postgres/i;
const realDate = (d: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const y = Number(d.slice(0, 4));
  if (y < 2000 || y > 2100) return false;
  const ms = Date.parse(`${d}T12:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === d;
};
// QA-DEF-1505 (#15): never show raw Postgres/PostgREST errors to coaches.
export function workshopError(e: unknown, fallback = 'The request failed. Nothing was lost.'): string {
  const rec = (e && typeof e === 'object' ? e : null) as { code?: unknown; message?: unknown } | null;
  const code = typeof rec?.code === 'string' ? rec.code : '';
  const msg = e instanceof Error ? e.message : (typeof rec?.message === 'string' ? rec.message : '');
  if (code === '23505') return /already enrolled/i.test(msg) ? 'This child is already enrolled.' : 'This record already exists. Refresh and try again.';
  if (code === '22023') {
    if (/this workshop is full|this workshop is cancelled|give a short reason/i.test(msg)) return msg;
    return 'Please check the workshop details and try again.';
  }
  if (['23514', '23502', '23503', '22007', '22008', '22P02'].includes(code)) return 'Please check the workshop title, dates, capacity and fees and try again.';
  if (code === '42501') return 'This workshop action is unavailable for your account. Refresh and try again.';
  if (staleCode(code) || code === '57014') return 'The request timed out or changed elsewhere. Refresh and try again.';
  if (['42P01', '42703', '42883'].includes(code) || code.startsWith('PGRST')) return 'Workshops are not ready on the server yet. Please try again later.';
  if (code || RAW_DB.test(msg)) return fallback;
  return msg || fallback;
}
const paise = (text: string, what: string) => {
  const t = text.trim(); if (t === '') return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) throw new Error(`${what} must be an amount in rupees, zero or more.`);
  const p = Math.round(Number(t) * 100);
  if (!Number.isSafeInteger(p) || p > MAX_PAISE) throw new Error(`${what} must be ₹1,000,000,000 or less.`);
  return p;
};
const fail = (e: unknown): never => { throw new Error(workshopError(e)); };
export async function createWorkshopRpc(db: Db, academy: string, f: WorkshopForm): Promise<string> {
  const title = f.title.trim(), startsOn = f.startsOn.trim(), endsOn = f.endsOn.trim();
  if (!title) throw new Error('Give the workshop a title.');
  if (title.length > 120) throw new Error('Workshop title must be 120 characters or fewer.');
  if (!Number.isInteger(f.capacity) || f.capacity < 1) throw new Error('Capacity must be at least 1.');
  if (f.capacity > 500) throw new Error('Capacity cannot be more than 500.');
  if (!realDate(startsOn) || !realDate(endsOn)) throw new Error('Enter valid start and end dates as YYYY-MM-DD.');
  if (endsOn < startsOn) throw new Error('The workshop must end on or after the day it starts.');
  const fee = paise(f.feeRupees, 'Fee'), kit = paise(f.kitRupees, 'Kit fee');
  const r = await db.rpc('create_workshop', { target_academy: academy, workshop_id: f.id, title_in: title, starts_on_in: startsOn, ends_on_in: endsOn, capacity_in: f.capacity, fee_paise_in: fee, kit_fee_paise_in: kit });
  if (r.error) fail(r.error);
  if (r.data !== f.id) throw new Error('Workshop save not confirmed.');
  return f.id;
}
export async function enrolRpc(db: Db, academy: string, workshop: string, student: string, withKit: boolean, request: string): Promise<EnrolResult> {
  const r = await db.rpc('enrol_in_workshop', { target_academy: academy, target_workshop: workshop, target_student: student, with_kit: withKit, enrol_request: request });
  if (r.error) fail(r.error);
  const d = r.data as EnrolResult | null;
  if (!d || typeof d.invoice_id !== 'string' || !Number.isInteger(d.total_paise) || !Array.isArray(d.lines)) throw new Error('Enrolment not confirmed.');
  return d;
}
export async function cancelWorkshopRpc(db: Db, academy: string, workshop: string, reason: string): Promise<{ notified: number; refunds: number }> {
  if (reason.trim().length < 3) throw new Error('Give a short reason for cancelling.');
  const r = await db.rpc('cancel_workshop', { target_academy: academy, target_workshop: workshop, cancel_reason: reason.trim() });
  if (r.error) fail(r.error);
  const d = r.data as { notified: number; channels: string[]; refunds: number } | null;
  if (!d || !Number.isInteger(d.notified) || !Array.isArray(d.channels) || d.channels.length !== 1 || d.channels[0] !== 'in_app') throw new Error('Cancellation not confirmed.');
  return { notified: d.notified, refunds: d.refunds };
}
type Reader = { from: (t: string) => any };
export async function loadWorkshops(db: Reader, academy: string) {
  const w = await db.from('workshops').select('id,title,starts_on,ends_on,capacity,fee_paise,kit_fee_paise,status').eq('academy_id', academy).order('starts_on', { ascending: false }).limit(50);
  if (w.error) fail(w.error);
  const e = await db.from('workshop_enrolments').select('workshop_id,student_id,with_kit').eq('academy_id', academy).limit(2000);
  if (e.error) fail(e.error);
  const n = new Map<string, number>(), byW = new Map<string, { student_id: string; with_kit: boolean }[]>();
  for (const r of (e.data ?? []) as { workshop_id: string; student_id?: string; with_kit?: boolean }[]) {
    n.set(r.workshop_id, (n.get(r.workshop_id) ?? 0) + 1);
    if (r.student_id) byW.set(r.workshop_id, [...(byW.get(r.workshop_id) ?? []), { student_id: r.student_id, with_kit: !!r.with_kit }]);
  }
  return ((w.data ?? []) as Omit<import('./WorkshopsCard').WorkshopRow, 'enrolled'>[]).map(x => ({ ...x, enrolled: n.get(x.id) ?? 0, enrolments: byW.get(x.id) ?? [] }));
}
