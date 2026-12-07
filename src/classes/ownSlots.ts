// S-16 own-slot source: the coach's private lessons (candidate 202612051870_coach_private_lessons) as OwnSlot for buildWeek().
// Fails closed: any error, malformed row or a cut-off list returns { ok: false } so My Week never shows a wrong or partial week as complete.
import type { OwnSlot } from './weekClash';

type Result = { data: unknown; error: unknown };
type Query = { select(cols: string): Query; eq(col: string, v: unknown): Query; gte(col: string, v: unknown): Query; lte(col: string, v: unknown): Query; order(col: string): Query; limit(n: number): PromiseLike<Result> };
export type OwnSlotClient = { from(table: string): Query };
export type OwnSlotsResult = { ok: true; slots: OwnSlot[] } | { ok: false };
const LIMIT = 200;
const isDateShape = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
// QA-DEF-1910: Date.parse rolls 2026-02-30 over to 2 March, so a date is real only when it round-trips unchanged.
const isDate = (d: string) => { if (!isDateShape(d)) return false; const t = Date.parse(`${d}T00:00:00Z`); return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === d; };
const hhmm = (t: unknown) => typeof t === 'string' && /^\d{2}:\d{2}/.test(t) ? t.slice(0, 5) : null;

export async function loadOwnSlots(client: OwnSlotClient | null | undefined, academy: string, from: string, to: string): Promise<OwnSlotsResult> {
  if (!client || !academy || !isDate(from) || !isDate(to) || from > to) return { ok: false };
  try {
    const { data, error } = await client.from('coach_private_lessons').select('id,lesson_date,start_time,end_time,place')
      .eq('academy_id', academy).gte('lesson_date', from).lte('lesson_date', to).order('lesson_date').limit(LIMIT + 1);
    if (error || !Array.isArray(data) || data.length > LIMIT) return { ok: false };
    const slots: OwnSlot[] = [];
    for (const r of data as Record<string, unknown>[]) {
      const start = hhmm(r.start_time), end = hhmm(r.end_time);
      if (typeof r.id !== 'string' || typeof r.lesson_date !== 'string' || !isDate(r.lesson_date) || !start || !end || typeof r.place !== 'string') return { ok: false };
      slots.push({ id: r.id, date: r.lesson_date, start, end, place: r.place });
    }
    return { ok: true, slots };
  } catch { return { ok: false }; }
}

// S-16 B5 "Add your own slot": checks the input before any call; coach_id defaults to the signed-in user and RLS allows the academy owner only.
type Insert = { insert(row: Record<string, unknown>): { select(cols?: string): { single(): PromiseLike<Result> } } };
export type OwnSlotWriter = { from(table: string): Insert };
export type OwnSlotInput = { date: string; start: string; end: string; place: string };
export type AddOwnSlotResult = { ok: true; slot: OwnSlot } | { ok: false; reason: string; field?: 'date' };
const isTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
export async function addOwnSlot(client: OwnSlotWriter | null | undefined, academy: string, input: OwnSlotInput): Promise<AddOwnSlotResult> {
  const place = input.place.trim();
  if (!isDateShape(input.date) || !isTime(input.start) || !isTime(input.end)) return { ok: false, reason: 'Enter a date and a start and end time.' };
  if (!isDate(input.date)) return { ok: false, reason: 'Enter a real date.', field: 'date' };
  if (input.end <= input.start) return { ok: false, reason: 'The end must be after the start.' };
  if (!place || place.length > 120) return { ok: false, reason: 'Say where or what (up to 120 characters).' };
  const failed = { ok: false as const, reason: 'Could not add the slot. Nothing was saved.' };
  if (!client || !academy) return failed;
  try {
    const { data, error } = await client.from('coach_private_lessons').insert({ academy_id: academy, lesson_date: input.date, start_time: input.start, end_time: input.end, place })
      .select('id,lesson_date,start_time,end_time,place').single();
    const r = data as Record<string, unknown> | null, s = hhmm(r?.start_time), e = hhmm(r?.end_time);
    if (error || !r || typeof r.id !== 'string' || !s || !e) return failed;
    return { ok: true, slot: { id: r.id, date: String(r.lesson_date), start: s, end: e, place: String(r.place) } };
  } catch { return failed; }
}
