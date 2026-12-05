// S-16 own-slot source: the coach's private lessons (candidate 202612051870_coach_private_lessons) as OwnSlot for buildWeek().
// Fails closed: any error, malformed row or a cut-off list returns { ok: false } so My Week never shows a wrong or partial week as complete.
import type { OwnSlot } from './weekClash';

type Result = { data: unknown; error: unknown };
type Query = { select(cols: string): Query; eq(col: string, v: unknown): Query; gte(col: string, v: unknown): Query; lte(col: string, v: unknown): Query; order(col: string): Query; limit(n: number): PromiseLike<Result> };
export type OwnSlotClient = { from(table: string): Query };
export type OwnSlotsResult = { ok: true; slots: OwnSlot[] } | { ok: false };
const LIMIT = 200;
const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(`${d}T00:00:00Z`));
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
