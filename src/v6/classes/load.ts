// The facts behind the class and teaching screens, read in one round. Row level security scopes every table; the academy filter keeps one space's rows out of another.
import { supabase } from '../../auth/client';
import type { ClassSession } from '../../classes/model';
import type { Batch, Enrolment, Student } from '../../roster/model';
import { loadPauses } from '../../roster/service';
import { assertWithinPages } from '../../shared/paging';
import { loadStaffBatches } from '../../staff/staffBatches';
import type { ClassRun } from '../today/model';
import { asStyle, type ClassRows } from './model';
import { LESSONS_BACK, loadTeachFacts, WEEK_MARGIN } from './teachFacts';
import { whoTeaches } from './whoTeaches';

type Res = { data: unknown; error: unknown };
type Query = PromiseLike<Res> & { [k in 'select' | 'eq' | 'gte' | 'lte' | 'is' | 'order' | 'range' | 'maybeSingle']: (...a: unknown[]) => Query };
export type RowsClient = { from: (table: string) => unknown };
const DAY = 86_400_000, PAGE = 1000;

export async function loadClassRows(i: { academyId: string; userId: string; timezone: string; /** An academy administrator. */ admin?: boolean; now?: Date; client?: RowsClient }): Promise<ClassRows> {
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
  const early = new Date(now.getTime() - LESSONS_BACK).toISOString(), late = new Date(now.getTime() + 35 * DAY + WEEK_MARGIN).toISOString();
  const given = loadStaffBatches(academyId), classes = Promise.all([
    given.then(b => b ?? all<Batch>('batches', () => own('batches', 'id,name,room,monthly_fee_paise,archived_at').order('name').order('id'))),
    all<ClassSession>('class_sessions', () => own('class_sessions', 'id,batch_id,starts_at,ends_at,room,status,attendance_revision,cancel_reason,notice_state').gte('starts_at', early).lte('starts_at', late).order('starts_at').order('id')),
    all<Student>('students', () => own('students', 'id,name,age_years,archived_at,created_at').order('name').order('id')),
    all<Enrolment>('enrolments', () => own('enrolments', 'id,student_id,batch_id,starts_on,ends_on').order('id')),
    loadPauses(academyId),
    soft(all<ClassRun>('class_runs', () => own('class_runs', 'session_id,started_at,ended_at').gte('started_at', since).order('started_at')), []),
    soft((async () => { const r = await (client.from('coach_persona') as Query).select('prefs').eq('user_id', i.userId).maybeSingle(); return (r.data as { prefs?: { courseStyle?: unknown } } | null)?.prefs ?? {}; })(), {}),
    loadTeachFacts(academyId, client),
  ]);
  const who = whoTeaches({ client, academyId, userId: i.userId, timezone: i.timezone, now, classes }); who.catch(() => undefined); // heard below
  const [batches, dates, students, enrolments, pauses, runs, prefs, facts] = await classes, theirs = await given ? [] : i.admin ? batches.map(b => b.id) : await who; // an invited coach is given only their own groups; an administrator teaches none, and may not read who does (QA-DEF-15095)
  const sessions = dates.filter(s => Date.parse(s.starts_at) >= Date.parse(since) && Date.parse(s.starts_at) <= Date.parse(until));
  const style = asStyle((prefs as { courseStyle?: unknown }).courseStyle);
  return { timezone: i.timezone, batches, sessions, students, enrolments, pauses, runs, courses: Object.keys(facts.started), agreed: facts.weeks, style, teach: { timezone: i.timezone, academy: academyId, since: early, now: now.toISOString(), style, batches, students, enrolments, sessions: dates, ...facts }, ...(theirs && { theirs }) };
}
