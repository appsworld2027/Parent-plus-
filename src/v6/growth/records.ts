// What the coach's own records say, for the words and starting numbers V6 draws with sample data (QA-DEF-13440, 13448). A failed read claims nothing.
import { supabase } from '../../auth/client';
import { snap } from './slide';

type Client = { from: (table: string) => any };
const DAY = 86_400_000, WEEKS = 4;
type Held = { ends_at: string; status: string };
/** A class that was not cancelled in each of the last four weeks: only then is the coach called structured and consistent. */
export function heldEveryWeek(rows: readonly Held[], now: Date): boolean {
  const ages = rows.filter(r => r.status !== 'cancelled').map(r => now.getTime() - Date.parse(r.ends_at));
  return Array.from({ length: WEEKS }, (_, w) => ages.some(a => a >= w * 7 * DAY && a < (w + 1) * 7 * DAY)).every(Boolean);
}
export async function loadSteady(academy: string, now = new Date(), client: Client | null = supabase): Promise<boolean> {
  try {
    const r = await client!.from('class_sessions').select('ends_at,status').eq('academy_id', academy).gte('ends_at', new Date(now.getTime() - WEEKS * 7 * DAY).toISOString()).lte('ends_at', now.toISOString()).order('ends_at', { ascending: false }).limit(1000);
    return !r.error && heldEveryWeek((r.data ?? []) as Held[], now);
  } catch { return false; }
}

export const STUDENTS = { min: 4, max: 30, step: 1 }, FEE = { min: 500, max: 5000, step: 100 };
export type Start = { students: number; fee: number };
const LOWEST: Start = { students: STUDENTS.min, fee: FEE.min };
/** The coach's average class size and middle fee, where the sliders can stand. */
export function startFrom(batches: readonly { id: string; monthly_fee_paise: number | null }[], enrolments: readonly { batch_id: string }[]): Start {
  if (!batches.length) return LOWEST;
  const ids = new Set(batches.map(b => b.id)), fees = batches.flatMap(b => (b.monthly_fee_paise ? [b.monthly_fee_paise / 100] : [])).sort((a, b) => a - b);
  const kids = enrolments.filter(e => ids.has(e.batch_id)), taught = new Set(kids.map(e => e.batch_id)).size; // an empty class says nothing about class size
  return { students: snap(taught ? kids.length / taught : 0, STUDENTS.min, STUDENTS.max, STUDENTS.step), fee: fees.length ? snap(fees[Math.floor((fees.length - 1) / 2)], FEE.min, FEE.max, FEE.step) : FEE.min };
}
/** `fees`: whether this person may see fees; if not, nothing is asked. */
export async function loadStart(academy: string, fees: boolean, client: Client | null = supabase): Promise<Start> {
  if (!fees) return LOWEST;
  try {
    const [b, e] = await Promise.all([client!.from('batches').select('id,monthly_fee_paise').eq('academy_id', academy).is('archived_at', null).limit(500), client!.from('enrolments').select('batch_id').eq('academy_id', academy).is('ends_on', null).limit(1000)]);
    return b.error || e.error ? LOWEST : startFrom(b.data ?? [], e.data ?? []);
  } catch { return LOWEST; }
}
