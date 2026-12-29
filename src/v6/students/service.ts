// The live side of the students and feedback screens. Every read and write goes through a service the earlier app already uses; row level security scopes them all.
import { newId } from './newId';
import { supabase } from '../../auth/client';
import { addBatchStudents, loadRoster } from '../../roster/service';
import { loadFamilies } from '../../roster/familiesService';
import type { FamilyRow } from '../../roster/families';
import type { Roster } from '../../roster/model';
import { namesInList } from './photoList';
import { scanRoster } from '../../onboarding/service';
import { localParts } from '../../classes/model';
import type { ClassRun } from '../today/model';
import { staffRole } from '../../staff/staffBatches';
import { whoTeaches } from '../classes/whoTeaches';
import type { FactRows } from '../classes/picked';
import { LESSONS_BACK, loadTeachFacts, WEEK_MARGIN } from '../classes/teachFacts';
import type { NewChild } from './send';
import type { Session } from './model';
import { seen } from '../shell/seen';

const DAY = 86_400_000;
const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };
export const dayIn = (timezone: string, at = new Date()) => localParts(at.toISOString(), timezone).date;

/** Only the name, and only while it is still the one on the screen (supabase/candidates/202612231950_v6_rename_student.sql). */
export async function rename(student: string, was: string, name: string): Promise<void> { const r = await client().rpc('v6_rename_student', { target_student: student, was, new_name: name }); if (r.error) throw r.error; }

export type People = { roster: Roster; sessions: Session[]; /** Classes the coach started or ended by hand. */ runs: ClassRun[]; /** What a class's lesson and skills are chosen from. */ teach: FactRows; /** Groups that another coach of the academy teaches. Left out: not asked for, or not known, which is not "none". */ theirs?: string[] };
/** The list, and the classes of the last two weeks and the next day (for "which class is this feedback about"). */
export async function loadPeople(academy: string, timezone: string, withSessions = false, userId = '', admin = false): Promise<People> {
  const since = new Date(Date.now() - LESSONS_BACK).toISOString();
  const sessions = async () => {
    if (!withSessions) return [];
    const r = await client().from('class_sessions').select('id,batch_id,starts_at,ends_at,status').eq('academy_id', academy).gte('starts_at', since).lte('starts_at', new Date(Date.now() + DAY + WEEK_MARGIN).toISOString()).order('starts_at', { ascending: false }).limit(1000);
    if (r.error) throw r.error; return (r.data ?? []) as Session[];
  };
  // Without them the planned hours decide, so a failed read is no reason to close the screen.
  const runs = async () => {
    if (!withSessions) return [];
    const r = await client().from('class_runs').select('session_id,started_at,ended_at').eq('academy_id', academy).gte('started_at', new Date(Date.now() - 14 * DAY).toISOString()).order('started_at', { ascending: false }).limit(500);
    return r.error ? [] : (r.data ?? []) as ClassRun[];
  };
  const lists = Promise.all([loadRoster(academy), sessions(), runs().catch(() => []), loadTeachFacts(academy)]);
  const who = withSessions && userId ? whoTeaches({ client: client(), academyId: academy, userId, timezone, now: new Date(), classes: lists }) : undefined; who?.catch(() => undefined); // heard below
  const [roster, dates, begun, facts] = await lists, now = Date.now(), theirs = who && (admin ? roster.batches.map(b => b.id) : await staffRole(academy).catch(() => null) === 'coach' ? [] : await who); // an invited coach is given only their own groups; an administrator teaches none, and may not read who does (QA-DEF-15095)
  const s = dates.filter(x => Date.parse(x.starts_at) >= now - 14 * DAY && Date.parse(x.starts_at) <= now + DAY);
  return { roster, sessions: s, runs: begun, teach: { timezone, academy, since, now: new Date(now).toISOString(), batches: roster.batches, students: roster.students, enrolments: roster.enrolments, sessions: dates, ...facts }, ...(theirs && { theirs }) };
}

export const newChildren = (names: string[]): NewChild[] => names.map(name => ({ id: newId(), name }));
export const putInClass = (academy: string, batch: string, child: string) => addBatchStudents(academy, batch, [child]);

/** `leftOut`: lines that were not read as a name. `cut`: the reader took only the first fifty rows. */
export type PhotoNames = { names: string[]; leftOut: number; cut: boolean };
/** The photo goes to the existing register reader, which keeps no copy. */
export async function namesInPhoto(academy: string, uri: string): Promise<PhotoNames | 'unreadable' | 'unavailable'> {
  try {
    const r = await scanRoster(academy, uri), table = r.students.length > 0, list = table ? { names: r.students.map(s => s.name.trim()).filter(Boolean), leftOut: 0 } : namesInList(r.rawLines);
    return list.names.length ? { ...list, cut: table && r.warnings.some(w => /first 50\b/.test(w)) } : 'unreadable';
  }
  catch (e) { return /readable|JPEG/i.test(e instanceof Error ? e.message : '') ? 'unreadable' : 'unavailable'; }
  finally { if (uri.startsWith('blob:')) URL.revokeObjectURL(uri); }
}

/** How each family stands. null when it could not be read: then nothing is said about it. */
export async function familiesOf(academy: string): Promise<FamilyRow[] | null> { try { return await loadFamilies(academy); } catch { return null; } }

export async function feedbackSince(academy: string, from: Date): Promise<{ batch_id: string; recorded_at: string | null }[]> {
  const r = await client().from('observations').select('batch_id,recorded_at').eq('academy_id', academy).eq('status', 'recorded').gte('recorded_at', from.toISOString()).limit(1000);
  if (r.error) throw r.error; return (r.data ?? []) as { batch_id: string; recorded_at: string | null }[];
}
/** The words a parent got: the message just sent, else the newest one that was. null when nothing was sent yet. */
export async function sentWords(academy: string, id?: string): Promise<string | null> {
  if (id && /^[0-9a-f-]{36}$/i.test(id)) {
    const r = await client().from('observations').select('note').eq('academy_id', academy).eq('id', id).eq('status', 'recorded').maybeSingle();
    if (r.error) throw r.error; if (r.data) return (r.data as { note: string }).note;
  }
  const r = await client().from('parent_feedback_handoffs').select('snapshot').eq('academy_id', academy).neq('state', 'cancelled').order('reviewed_at', { ascending: false }).limit(1);
  if (r.error) throw r.error; return ((r.data ?? [])[0] as { snapshot?: { note?: string } } | undefined)?.snapshot?.note ?? null;
}
/** The families as last read, for the first look of "Sent to parents" only; a picture is never shared on it (familiesOf asks each time). In memory, one academy, gone at sign-out. */
let families: { academy: string; all: FamilyRow[] } | null = null, reader = 0; seen.onForget(() => { families = null; reader++; });
const familiesShown = async (academy: string) => { const mine = reader, all = await familiesOf(academy); if (all && mine === reader) families = { academy, all }; return all; };
const unconnected = (all: FamilyRow[], kids: string[]) => all.filter(f => kids.includes(f.student_id) && f.status !== 'connected').length;
/** Of these children, how many families are not connected yet, so that what was sent to them waits. 0 when it cannot be read: nothing is claimed. */
export const waitingFor = async (academy: string, kids: string[]) => unconnected((await familiesShown(academy)) ?? [], kids);
/** The same from what was read before, so that "Sent to parents" has its line, and its room, from the start. */
export const waitingKnown = (academy: string, kids: string[]) => (families?.academy === academy ? unconnected(families.all, kids) : 0);
/** Read while the message goes, for the screen after it. */
export const foresee = (academy: string) => { void familiesShown(academy); };
