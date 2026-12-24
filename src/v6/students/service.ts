// The live side of the students and feedback screens. Every read and write goes through a service the earlier app already uses; row level security scopes them all.
import { newId } from './newId';
import { supabase } from '../../auth/client';
import { getPack, type PackCode } from '../../curriculum';
import type { Library } from '../../library';
import type { LookCoach } from '../../ui/v6/look';
import { addBatchStudents, loadRoster } from '../../roster/service';
import { loadFamilies } from '../../roster/familiesService';
import type { FamilyRow } from '../../roster/families';
import type { Roster } from '../../roster/model';
import { namesFromLines } from '../../onboarding/model';
import { scanRoster } from '../../onboarding/service';
import { localParts } from '../../classes/model';
import { v6Course } from '../../onboarding/v6Subjects';
import type { ClassRun } from '../today/model';
import { planFor } from '../today/teach';
import type { NewChild } from './send';
import type { SeenFact, Session, Suggested } from './model';

const DAY = 86_400_000;
const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };
export const dayIn = (timezone: string, at = new Date()) => localParts(at.toISOString(), timezone).date;

/** Only the name, and only while it is still the one on the screen (supabase/candidates/202612231950_v6_rename_student.sql). */
export async function rename(student: string, was: string, name: string): Promise<void> { const r = await client().rpc('v6_rename_student', { target_student: student, was, new_name: name }); if (r.error) throw r.error; }

export type People = { roster: Roster; sessions: Session[]; /** Classes the coach started or ended by hand. */ runs: ClassRun[] };
/** The list, and the classes of the last two weeks and the next day (for "which class is this feedback about"). */
export async function loadPeople(academy: string, withSessions = false): Promise<People> {
  const sessions = async () => {
    if (!withSessions) return [];
    const r = await client().from('class_sessions').select('id,batch_id,starts_at,ends_at,status').eq('academy_id', academy).gte('starts_at', new Date(Date.now() - 14 * DAY).toISOString()).lte('starts_at', new Date(Date.now() + DAY).toISOString()).order('starts_at', { ascending: false }).limit(500);
    if (r.error) throw r.error; return (r.data ?? []) as Session[];
  };
  // Without them the planned hours decide, so a failed read is no reason to close the screen.
  const runs = async () => {
    if (!withSessions) return [];
    const r = await client().from('class_runs').select('session_id,started_at,ended_at').eq('academy_id', academy).gte('started_at', new Date(Date.now() - 14 * DAY).toISOString()).order('started_at', { ascending: false }).limit(500);
    return r.error ? [] : (r.data ?? []) as ClassRun[];
  };
  const [roster, s, begun] = await Promise.all([loadRoster(academy), sessions(), runs().catch(() => [])]);
  return { roster, sessions: s, runs: begun };
}

export const newChildren = (names: string[]): NewChild[] => names.map(name => ({ id: newId(), name }));
export const putInClass = (academy: string, batch: string, child: string) => addBatchStudents(academy, batch, [child]);

/** The photo goes to the existing register reader, which keeps no copy. */
export async function namesInPhoto(academy: string, uri: string): Promise<string[] | 'unreadable' | 'unavailable'> {
  try { const r = await scanRoster(academy, uri), names = (r.students.length ? r.students : namesFromLines(r.rawLines)).map(s => s.name.trim()).filter(Boolean); return names.length ? names : 'unreadable'; }
  catch (e) { return /readable|JPEG/i.test(e instanceof Error ? e.message : '') ? 'unreadable' : 'unavailable'; }
  finally { if (uri.startsWith('blob:')) URL.revokeObjectURL(uri); }
}

/** How each family stands. null when it could not be read: then nothing is said about it. */
export async function familiesOf(academy: string): Promise<FamilyRow[] | null> { try { return await loadFamilies(academy); } catch { return null; } }

const FOUR = ['drawing', 'phonetics', 'gymnastics', 'football'];
/** The five skills of the coach's subject: V6's own for its four subjects, else the course pack's. */
export function skillsFor(coach: LookCoach, lib: Library): string[] {
  if (FOUR.includes(coach.subject)) return lib.text(`feedback.skills-${coach.subject}` as 'feedback.skills-drawing').split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
  return getPack(v6Course(coach.subject) as PackCode).observationDimensions.slice(0, 5).map(s => s[0].toUpperCase() + s.slice(1));
}
/** What the empty fields offer: the topic of that class's plan, and V6's idea for home. A plan's own title is a headline ("Listen. Discover. Say."), so the library has a plain topic for it; a plan without one offers nothing. */
export function suggestedFor(coach: LookCoach, lib: Library, session: Session | null): Suggested {
  const title = session && planFor(coach.subject, session)?.title, plan = title && getPack(v6Course(coach.subject) as PackCode).sessionTemplates.find(p => p.title === title);
  return { topic: plan ? lib.text(`feedback.topic-${plan.id}` as 'feedback.topic-dr-shapes-characters') : '', home: FOUR.includes(coach.subject) ? lib.text(`feedback.home-${coach.subject}` as 'feedback.home-drawing') : '' };
}

export async function factsOf(academy: string, child: string): Promise<SeenFact[]> {
  const r = await client().from('feedback_facts').select('skills,milestone,recorded_at').eq('academy_id', academy).eq('student_id', child).order('recorded_at', { ascending: false }).limit(200);
  if (r.error) { if (['42P01', 'PGRST205'].includes(String(r.error.code))) return []; throw r.error; }
  return ((r.data ?? []) as { skills: string[] | null; milestone: string | null; recorded_at: string }[]).map(f => ({ skills: f.skills ?? [], milestone: f.milestone ?? '', at: f.recorded_at }));
}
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
/** Of these children, how many families are not connected yet, so that what was sent to them waits. 0 when it cannot be read: nothing is claimed. */
export const waitingFor = async (academy: string, kids: string[]) => { const all = await familiesOf(academy); return all ? all.filter(f => kids.includes(f.student_id) && f.status !== 'connected').length : 0; };
