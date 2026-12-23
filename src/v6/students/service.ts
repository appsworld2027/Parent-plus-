// The live side of the students and feedback screens. Every read and write goes through a service the earlier app already uses; row level security scopes them all.
import { randomUUID } from 'expo-crypto';
import { supabase } from '../../auth/client';
import { getPack, type PackCode } from '../../curriculum';
import type { Library } from '../../library';
import type { LookCoach } from '../../ui/v6/look';
import { addBatchStudents, loadRoster, saveStudent } from '../../roster/service';
import { loadFamilies } from '../../roster/familiesService';
import type { FamilyRow } from '../../roster/families';
import type { Roster } from '../../roster/model';
import { namesFromLines } from '../../onboarding/model';
import { scanRoster } from '../../onboarding/service';
import { approveVoiceDraft, defaultReviewClient, type ReviewClient, type ReviewItem } from '../../voice/service';
import { localParts } from '../../classes/model';
import { planFor } from '../today/teach';
import type { SeenFact, Session, Suggested } from './model';

const DAY = 86_400_000;
const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };
export const dayIn = (timezone: string, at = new Date()) => localParts(at.toISOString(), timezone).date;

export type People = { roster: Roster; sessions: Session[] };
/** The list, and the classes of the last two weeks and the next day (for "which class is this feedback about"). */
export async function loadPeople(academy: string, withSessions = false): Promise<People> {
  const sessions = async () => {
    if (!withSessions) return [];
    const r = await client().from('class_sessions').select('id,batch_id,starts_at,ends_at,status').eq('academy_id', academy).gte('starts_at', new Date(Date.now() - 14 * DAY).toISOString()).lte('starts_at', new Date(Date.now() + DAY).toISOString()).order('starts_at', { ascending: false }).limit(500);
    if (r.error) throw r.error; return (r.data ?? []) as Session[];
  };
  const [roster, s] = await Promise.all([loadRoster(academy), sessions()]);
  return { roster, sessions: s };
}

export type NewChild = { id: string; name: string };
export const newChildren = (names: string[]): NewChild[] => names.map(name => ({ id: randomUUID(), name }));
/** Saves each child on its own. The ids are made once, so trying again cannot save a child twice. Returns the ones not saved. */
export async function addChildren(academy: string, kids: NewChild[], batch: string | null, save: typeof saveStudent = saveStudent): Promise<NewChild[]> {
  const left: NewChild[] = [];
  for (const k of kids) {
    try { await save(academy, { id: k.id, name: k.name, age: '', guardian: '', email: '', phone: '', batches: batch ? [batch] : [] }); } catch { left.push(k); }
  }
  return left;
}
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
  return getPack(coach.subject as PackCode).observationDimensions.slice(0, 5).map(s => s[0].toUpperCase() + s.slice(1));
}
/** What the empty fields offer: the topic of that class's plan, and V6's idea for home. */
export function suggestedFor(coach: LookCoach, lib: Library, session: Session | null): Suggested {
  return { topic: session ? planFor(coach.subject, session)?.title ?? '' : '', home: FOUR.includes(coach.subject) ? lib.text(`feedback.home-${coach.subject}` as 'feedback.home-drawing') : '' };
}

// ---------- sending ----------
export type Outgoing = { /** Made once per wording, so a second tap or a retry sends the same message, never a second one. */ id: string; academy: string; batch: string; child: string | null; text: string; starts: string[]; inClass: { id: string; name: string }[]; everyone: { id: string; name: string }[]; skills: string[]; milestone: string };
/** The only way a message from the form leaves: called by "Approve and send" with the words on the screen (V6-R-24). The checks and the two server calls are the voice review's own. */
export async function sendApproved(m: Outgoing, rc: ReviewClient = defaultReviewClient()): Promise<void> {
  const item: ReviewItem = { id: m.id, studentId: m.child, text: m.text, scope: m.child ? 'student' : 'batch', decision: 'approve', flag: null };
  await approveVoiceDraft({ academy: m.academy, batch: m.batch, draftId: null, items: [item], batchStudents: m.inClass, everyone: m.everyone, starts: m.starts }, rc);
  // What was seen in one child feeds their progress. A group message is about no child, so it adds to nobody's. The message is already sent: a failure here is not one.
  if (m.child && (m.skills.length || m.milestone.trim())) try { await rc.rpc('v6_save_feedback_facts', { target_observation: m.id, seen_skills: m.skills, reached_milestone: m.milestone.trim() }); } catch { /* progress only */ }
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
