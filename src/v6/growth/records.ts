// What the coach's own records say, for the words and starting numbers V6 draws with sample data (QA-DEF-13440, 13448). A failed read claims nothing.
import { supabase } from '../../auth/client';
import { agesOfClass, type AgeBand } from '../../curriculum';
import { localParts } from '../../classes/model';
import { seatsFree } from '../../trials/seats';
import type { TrialRow } from '../../trials/rules';
import { snap } from './slide';

type Client = { from: (table: string) => any };
const DAY = 86_400_000, WEEKS = 4;
type Held = { id?: string; ends_at: string; status: string; /** Above 0: attendance was saved for it. */ attendance_revision?: number | null };
/** A class that took place in each of the last four weeks (attendance saved, or run in the app; a date in the timetable proves nothing, QA-DEF-13618): only then is the coach called structured and consistent. */
export function heldEveryWeek(rows: readonly Held[], now: Date, run: ReadonlySet<string> = new Set()): boolean {
  const ages = rows.filter(r => r.status !== 'cancelled' && ((r.attendance_revision ?? 0) > 0 || (!!r.id && run.has(r.id)))).map(r => now.getTime() - Date.parse(r.ends_at));
  return Array.from({ length: WEEKS }, (_, w) => ages.some(a => a >= w * 7 * DAY && a < (w + 1) * 7 * DAY)).every(Boolean);
}
export async function loadSteady(academy: string, now = new Date(), client: Client | null = supabase): Promise<boolean> {
  try {
    const since = new Date(now.getTime() - WEEKS * 7 * DAY).toISOString(), runs = Promise.resolve(client!.from('class_runs').select('session_id').eq('academy_id', academy).gte('started_at', since).limit(1000)).catch(() => null); // not read: attendance alone decides
    const r = await client!.from('class_sessions').select('id,ends_at,status,attendance_revision').eq('academy_id', academy).gte('ends_at', since).lte('ends_at', now.toISOString()).order('ends_at', { ascending: false }).limit(1000);
    const ran = new Set<string>((((await runs) as { data?: { session_id: string }[] | null } | null)?.data ?? []).map(x => x.session_id)); return !r.error && heldEveryWeek((r.data ?? []) as Held[], now, ran);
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

/** What the classes hold. No `bands` and `free` undefined: not known, so nothing is said about it. */
export type Room = { /** Age groups of the coach's classes. */ bands: AgeBand[]; /** Places free in all classes together. */ free?: number };
export const NOT_KNOWN: Room = { bands: [] };
type Sized = { id: string; name: string; capacity: number | null };
type Kept = { batch_id: string; student_id: string; starts_on: string; ends_on: string | null };
type Trial = Pick<TrialRow, 'batch_id' | 'status' | 'hold_expires_at' | 'family_reply'>;
const inClass = (e: Kept, today: string) => !e.ends_on || e.ends_on >= today; // a child who starts next week has the place already
/** undefined unless every class says how many it holds. */
export function freePlaces(batches: readonly Sized[], enrolled: readonly Kept[], trials: readonly Trial[], today: string, now: Date): number | undefined {
  if (!batches.length || batches.some(b => typeof b.capacity !== 'number')) return undefined;
  return batches.reduce((n, b) => n + seatsFree(b.capacity, enrolled.filter(e => e.batch_id === b.id && inClass(e, today)).length, trials.filter(t => t.batch_id === b.id), now), 0);
}
const MOST = 1000;
export async function loadRoom(academy: string, timezone: string, now = new Date(), client: Client | null = supabase): Promise<Room> {
  // A list that may have been cut short is no list to count.
  const rows = async <R,>(table: string, columns: string, live?: string): Promise<R[] | null> => { let q = client!.from(table).select(columns).eq('academy_id', academy); if (live) q = q.is(live, null); const r = await q.limit(MOST); return r.error || !Array.isArray(r.data) || r.data.length >= MOST ? null : r.data; };
  try {
    const [batches, enrolled, students, trials] = await Promise.all([rows<Sized>('batches', 'id,name,capacity', 'archived_at'), rows<Kept>('enrolments', 'batch_id,student_id,starts_on,ends_on'),
      rows<{ id: string; age_years: number | null }>('students', 'id,age_years', 'archived_at'), rows<Trial>('trial_requests', 'batch_id,status,hold_expires_at,family_reply')]);
    if (!batches || !enrolled || !students) return NOT_KNOWN;
    const today = localParts(now.toISOString(), timezone).date, taught = batches.map(b => agesOfClass({ className: b.name, studentAges: students.filter(s => enrolled.some(e => e.batch_id === b.id && e.student_id === s.id && inClass(e, today))).map(s => s.age_years) }));
    return { bands: [...new Set(taught.filter((a): a is AgeBand => !!a))], free: trials ? freePlaces(batches, enrolled, trials, today, now) : undefined };
  } catch { return NOT_KNOWN; }
}
