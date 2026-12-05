// V7 S-42 service: the coach screen's calls to the workshop RPCs (candidate 202612051600). Money is whole paise; every answer is confirmed or the call fails closed.
type Db = { rpc: (name: string, args: Record<string, unknown>) => any };
export type WorkshopForm = { id: string; title: string; startsOn: string; endsOn: string; capacity: number; feeRupees: string; kitRupees: string };
export type EnrolResult = { invoice_id: string; total_paise: number; lines: { kind: 'fee' | 'kit'; amount_paise: number }[] };
export const formatRupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const paise = (text: string, what: string) => {
  const t = text.trim(); if (t === '') return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) throw new Error(`${what} must be an amount in rupees, zero or more.`);
  return Math.round(Number(t) * 100);
};
const fail = (e: unknown): never => { throw e instanceof Error ? e : new Error((e as { message?: string })?.message ?? 'The request failed.'); };
export async function createWorkshopRpc(db: Db, academy: string, f: WorkshopForm): Promise<string> {
  if (!f.title.trim()) throw new Error('Give the workshop a title.');
  if (!Number.isInteger(f.capacity) || f.capacity < 1) throw new Error('Capacity must be at least 1.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.startsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(f.endsOn) || f.endsOn < f.startsOn) throw new Error('The workshop must end on or after the day it starts.');
  const fee = paise(f.feeRupees, 'Fee'), kit = paise(f.kitRupees, 'Kit fee');
  const r = await db.rpc('create_workshop', { target_academy: academy, workshop_id: f.id, title_in: f.title.trim(), starts_on_in: f.startsOn, ends_on_in: f.endsOn, capacity_in: f.capacity, fee_paise_in: fee, kit_fee_paise_in: kit });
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
  if (w.error) throw w.error;
  const e = await db.from('workshop_enrolments').select('workshop_id').eq('academy_id', academy).limit(2000);
  if (e.error) throw e.error;
  const n = new Map<string, number>(); for (const r of (e.data ?? []) as { workshop_id: string }[]) n.set(r.workshop_id, (n.get(r.workshop_id) ?? 0) + 1);
  return ((w.data ?? []) as Omit<import('./WorkshopsCard').WorkshopRow, 'enrolled'>[]).map(x => ({ ...x, enrolled: n.get(x.id) ?? 0 }));
}
