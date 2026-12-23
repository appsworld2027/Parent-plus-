// The facts behind the class and teaching screens, read in one round. Row level security scopes every table; the academy filter keeps one space's rows out of another.
import { supabase } from '../../auth/client';
import type { ClassSession } from '../../classes/model';
import type { Batch, Enrolment, Student } from '../../roster/model';
import { loadPauses } from '../../roster/service';
import { assertWithinPages } from '../../shared/paging';
import { loadStaffBatches } from '../../staff/staffBatches';
import type { ClassRun } from '../today/model';
import { asStyle, type ClassRows } from './model';

type Res = { data: unknown; error: unknown };
type Query = PromiseLike<Res> & { [k in 'select' | 'eq' | 'gte' | 'lte' | 'is' | 'order' | 'range' | 'maybeSingle']: (...a: unknown[]) => Query };
export type RowsClient = { from: (table: string) => unknown };
const DAY = 86_400_000, PAGE = 1000;
type Given = { batch_id: string; version?: number; stages?: { name?: string }[] };
/** The newest version counts: that is the one parents see. */
function agreedWeeks(paths: Given[]): Record<string, string[]> {
  const newest = new Map<string, Given>(); for (const p of paths) if (p.stages && (p.version ?? 0) > (newest.get(p.batch_id)?.version ?? -1)) newest.set(p.batch_id, p);
  return Object.fromEntries([...newest].map(([id, p]) => [id, p.stages!.map(s => s.name ?? '').filter(Boolean)]));
}

export async function loadClassRows(i: { academyId: string; userId: string; timezone: string; now?: Date; client?: RowsClient }): Promise<ClassRows> {
  const { academyId, now = new Date() } = i, client = i.client ?? (supabase as unknown as RowsClient | null);
  if (!client) throw new Error('Client unavailable');
  const own = (table: string, columns: string) => (client.from(table) as Query).select(columns).eq('academy_id', academyId);
  async function all<T>(name: string, query: () => Query): Promise<T[]> {
    const rows: T[] = [];
    for (let from = 0; ; from += PAGE) {
      assertWithinPages(from, PAGE, name);
      const r = await query().range(from, from + PAGE - 1); if (r.error) throw r.error;
      const page = (r.data ?? []) as T[]; rows.push(...page); if (page.length < PAGE) return rows;
    }
  }
  const soft = <T,>(work: Promise<T>, otherwise: T) => work.catch(() => otherwise);
  const since = new Date(now.getTime() - 8 * DAY).toISOString(), until = new Date(now.getTime() + 35 * DAY).toISOString();
  const [batches, sessions, students, enrolments, pauses, runs, paths, prefs] = await Promise.all([
    loadStaffBatches(academyId).then(b => b ?? all<Batch>('batches', () => own('batches', 'id,name,room,monthly_fee_paise,archived_at').order('name').order('id'))),
    all<ClassSession>('class_sessions', () => own('class_sessions', 'id,batch_id,starts_at,ends_at,room,status,attendance_revision,cancel_reason,notice_state').gte('starts_at', since).lte('starts_at', until).order('starts_at').order('id')),
    all<Student>('students', () => own('students', 'id,name,age_years,archived_at,created_at').order('name').order('id')),
    all<Enrolment>('enrolments', () => own('enrolments', 'id,student_id,batch_id,starts_on,ends_on').order('id')),
    loadPauses(academyId),
    soft(all<ClassRun>('class_runs', () => own('class_runs', 'session_id,started_at,ended_at').gte('started_at', since).order('started_at')), []),
    soft(all<Given>('batch_teaching_paths', () => own('batch_teaching_paths', 'batch_id,version,stages').order('created_at')), []),
    soft((async () => { const r = await (client.from('coach_persona') as Query).select('prefs').eq('user_id', i.userId).maybeSingle(); return (r.data as { prefs?: { courseStyle?: unknown } } | null)?.prefs ?? {}; })(), {}),
  ]);
  return { timezone: i.timezone, batches, sessions, students, enrolments, pauses, runs, courses: [...new Set(paths.map(p => p.batch_id))], agreed: agreedWeeks(paths), style: asStyle((prefs as { courseStyle?: unknown }).courseStyle) };
}
