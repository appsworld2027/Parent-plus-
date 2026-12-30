// The facts behind Today, read in one round of requests whose number does not grow with the academy.
// Row level security scopes every table; the academy filter keeps one space's rows out of another.
import { onlyHarm, type SpokenDraft } from '../students/onPhone';
import { supabase } from '../../auth/client';
import { assertWithinPages } from '../../shared/paging';
import { batchNames as staffBatchNames, staffRole, type BatchNamesRead } from '../../staff/staffBatches';
import { isSafetyFlag } from '../../voice/service';
import { isPausedOn, type Pause } from '../../roster/pauses';
import { LESSONS_BACK, lastTeachFacts, loadTeachFacts, WEEK_MARGIN, type TeachFacts } from '../classes/teachFacts';
import { teamKnown } from '../classes/whoTeaches';
import type { Mark, Marks } from '../../classes/model';
import { declaredCoachType, declaredTeachingFields } from '../../persona/declared';
import type { AboutCoach, WeekFrom } from '../coachType';
import type { SavedNote } from '../students/ownerReview';
import type { Team } from './team';
import type { ClassRun, DraftRows, TodayRows, TodaySession } from './model';

type Res = { data: unknown; error: unknown; count?: number | null };
type Query = PromiseLike<Res> & { [k in 'select' | 'eq' | 'neq' | 'gte' | 'lte' | 'in' | 'is' | 'order' | 'limit' | 'range' | 'maybeSingle']: (...a: unknown[]) => Query };
export type TodayClient = { from: (table: string) => unknown };
export type LoadInput = {
  academyId: string; userId: string; timezone: string; now?: Date; client?: TodayClient;
  /** A staff coach reads class names through staff_batch_list; tests pass none. */
  batchNames?: typeof staffBatchNames;
  /** Does anybody else work in this academy? Asked for its owner only. */
  staff?: () => Promise<boolean | undefined>;
  /** Messages that coaches saved for the owner to send. Asked for the owner only. */
  forOwner?: () => Promise<SavedNote[]>;
  team?: () => Promise<Team>;
  /** Words of Voice that wait on this phone. */
  spoken?: () => Promise<SpokenDraft[]>;
  /** Given: what is known about the courses holds nothing back for longer than SLOW_FACTS_MS. The rows come without it, and `later` gets what puts the answer into them (QA-DEF-15058). */
  later?: (complete: (rows: TodayRows) => TodayRows) => void;
};
/** So long the courses may take once everything else is here. */
export const SLOW_FACTS_MS = 1000;
/** Not known yet: as after a read that failed no lesson is offered, and nobody is told that a course is missing; but it `waits`, so nobody is told that it failed either. */
const NOT_YET: TeachFacts = { kit: [], started: {}, weeks: {}, months: {}, taught: {}, unread: true, waits: true, remembered: true };
/** The rows without what was known of the courses: nothing of an older answer stays beside the new one. */
const without = ({ kit: _1, started: _2, weeks: _3, months: _4, taught: _5, ages: _6, subjects: _7, asks: _8, first: _9, from: _10, unread: _11, waits: _12, remembered: _13, ...rest }: TodayRows['teach'] & Partial<TeachFacts>) => rest;
const courseOf = (facts: TeachFacts) => ({ courseSince: Object.values(facts.started).sort()[0] ?? null, courseUnknown: !!facts.unread && !Object.keys(facts.started).length });

const DAY = 86_400_000, PAGE = 1000;
const WAYS: readonly WeekFrom[] = ['voice', 'photo', 'text', 'manual'];
const perClass = (marks: { session_id: string }[]) => marks.reduce<Record<string, number>>((n, m) => ({ ...n, [m.session_id]: (n[m.session_id] ?? 0) + 1 }), {});
const perChild = (marks: { session_id: string; student_id: string; status: Mark }[]) => { const by: Record<string, Marks> = {}; for (const m of marks) (by[m.session_id] ??= {})[m.student_id] = m.status; return by; };
/** Twelve weeks behind for the rhythm, five ahead for the next class and the four-week plan. */
const BEHIND = 84 * DAY, AHEAD = 35 * DAY;

export async function loadTodayRows(input: LoadInput): Promise<TodayRows> {
  const { academyId, userId, timezone, now = new Date() } = input;
  const client = input.client ?? (supabase as unknown as TodayClient | null);
  if (!client) throw new Error('Client unavailable');
  const table = (name: string) => client.from(name) as Query;
  const own = (name: string, columns: string, count?: boolean) => table(name).select(columns, count ? { count: 'exact' } : undefined).eq('academy_id', academyId);
  const must = async (q: PromiseLike<Res>) => { const r = await q; if (r.error) throw r.error; return r; };
  const soft = async <T,>(work: () => Promise<T>, fallback: T): Promise<T> => { try { return await work(); } catch { return fallback; } };
  async function all<T>(name: string, query: () => Query): Promise<T[]> {
    const rows: T[] = [];
    for (let at = 0; ; at += PAGE) {
      assertWithinPages(at, PAGE, name);
      const page = ((await must(query().range(at, at + PAGE - 1))).data ?? []) as T[];
      rows.push(...page);
      if (page.length < PAGE) return rows;
    }
  }

  const ownBatches = () => own('batches', 'id,name,archived_at').order('name') as unknown as PromiseLike<BatchNamesRead>;
  const batches = (input.batchNames ? input.batchNames(academyId, ownBatches) : ownBatches()).then(r => {
    if (r.error) throw r.error;
    return ((r.data ?? []) as { id: string; name: string; archived_at?: string | null }[]).filter(b => !b.archived_at).map(b => ({ id: b.id, name: b.name }));
  });
  const from = now.getTime() - BEHIND, until = now.getTime() + AHEAD;
  const since = new Date(now.getTime() - LESSONS_BACK).toISOString(); let style: string | undefined;
  const sessions = all<TodaySession>('class_sessions', () => own('class_sessions', 'id,batch_id,starts_at,ends_at,status,room,attendance_revision')
    .gte('starts_at', since).lte('starts_at', new Date(until + WEEK_MARGIN).toISOString()).order('starts_at').order('id'));
  // Names are needed for the first six chips and for any waiting update, so ids come with them.
  const students = all<{ id: string; name: string; age_years: number | null; archived_at?: string | null }>('students', () => own('students', 'id,name,age_years,archived_at').order('created_at').order('id'));
  const enrolments = all<{ id?: string; batch_id: string; student_id: string; starts_on: string; ends_on: string | null }>('enrolments', () => own('enrolments', 'id,batch_id,student_id,starts_on,ends_on').order('id'));
  // Not readable: nobody shows as paused, as in the student list.
  const pauses = soft(() => all<Pause>('pauses', () => own('enrolment_pauses', 'enrolment_id,paused_from,paused_until,cancelled_at').is('cancelled_at', null).order('id')), []);
  const drafts = soft(async () => ((await must(own('voice_drafts', 'id,voice_notes(batch_id),voice_draft_items(id,student_id,name_unclear,text,status,scope,flag_category)').eq('status', 'draft').order('created_at').limit(20))).data ?? []) as
    { id: string; voice_notes?: { batch_id: string } | { batch_id: string }[]; voice_draft_items?: { id: string; student_id: string | null; name_unclear: boolean; text: string; status: string; scope: string; flag_category: string | null }[] }[], []);
  const runs = soft(async () => ((await must(own('class_runs', 'session_id,started_at,ended_at').gte('started_at', new Date(now.getTime() - BEHIND).toISOString()).order('started_at', { ascending: false }).limit(PAGE))).data ?? []) as ClassRun[], []);
  const feedback = soft(async () => ((await must(own('observations', 'batch_id,recorded_at').eq('status', 'recorded').order('recorded_at', { ascending: false }).limit(100))).data ?? []) as { batch_id: string; recorded_at: string }[], null);
  const marked = soft(async () => ((await must(own('attendance', 'session_id,student_id,status').gte('updated_at', new Date(now.getTime() - DAY).toISOString()).limit(PAGE))).data ?? []) as { session_id: string; student_id: string; status: Mark }[], []);
  const visit = soft<{ at: string | null; about?: AboutCoach }>(async () => {
    const row = (await must(table('coach_persona').select('prefs').eq('user_id', userId).maybeSingle())).data as { prefs?: { lastSeenAt?: unknown; weekFrom?: unknown; courseStyle?: unknown } } | null, prefs = row?.prefs ?? {}; if (typeof prefs.courseStyle === 'string') style = prefs.courseStyle;
    const about: AboutCoach = { corrected: declaredCoachType(prefs), teaches: declaredTeachingFields(prefs).teachingMode, weekFrom: WAYS.find(w => w === prefs.weekFrom) ?? null };
    return { at: typeof prefs.lastSeenAt === 'string' ? prefs.lastSeenAt : null, about };
  }, { at: null });
  const others = soft(async () => input.staff?.(), undefined);
  const savedNotes = soft(async () => (await input.forOwner?.()) ?? [], []), who = soft(async () => input.team && teamKnown({ read: input.team, academyId, userId, timezone, now, classes: Promise.all([batches, sessions, students, enrolments]) }), undefined);

  const teaching = loadTeachFacts(academyId, client); teaching.catch(() => undefined); // heard below
  const [groups, dates, known, joined, away, waiting, classRuns, sent, { at: lastSeenAt, about }, attended, staff, forOwner, team] = await Promise.all([batches, sessions, students, enrolments, pauses, drafts, runs, feedback, visit, marked, others, savedNotes, who]);
  const teamUnknown = !!input.team && !team && await soft(() => staffRole(academyId), null) !== 'coach'; // an invited coach is given only their own classes
  let timer: ReturnType<typeof setTimeout> | undefined;
  const inTime = input.later ? await Promise.race([teaching, new Promise<null>(r => { timer = setTimeout(r, SLOW_FACTS_MS, null); })]).finally(() => clearTimeout(timer)) : await teaching, facts = inTime ?? lastTeachFacts(academyId) ?? NOT_YET;
  // A group whose dates were never saved (the server refused them) and where no child ever was is no class yet: the week is still asked for (QA-DEF-15001). One that only begins later is looked up; not known, it stays.
  // A coach who was given a class keeps it: its dates are the owner's to add.
  const held = new Set([...dates, ...joined].map(x => x.batch_id)), bare = team?.joinedAt ? [] : groups.filter(x => !held.has(x.id)).map(x => x.id);
  const later = bare.length ? await soft(async () => new Set(((await must(own('class_sessions', 'batch_id').in('batch_id', bare).limit(PAGE))).data as { batch_id: string }[]).map(x => x.batch_id)), new Set(bare)) : null;
  const b = later ? groups.filter(x => held.has(x.id) || later.has(x.id)) : groups;
  const s = dates.filter(x => Date.parse(x.starts_at) >= from && Date.parse(x.starts_at) <= until);
  const kids = known.filter(k => !k.archived_at); // `known` also has those who left: a note may name none of them
  const names = new Map(kids.map(k => [k.id, k.name]));
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const inClass = new Map<string, Set<string>>(), paused = new Set(joined.filter(e => isPausedOn(away, e.id, today)).map(e => `${e.batch_id} ${e.student_id}`)), isPaused = (batch: string, child: string) => paused.has(`${batch} ${child}`);
  for (const e of joined) if ((!e.ends_on || e.ends_on >= today) && names.has(e.student_id)) inClass.set(e.batch_id, (inClass.get(e.batch_id) ?? new Set()).add(e.student_id));
  const onPhone = input.spoken ? await soft(input.spoken, []) : [];
  const draftRows: DraftRows[] = [...waiting, ...onPhone.map(d => ({ id: d.draftId, here: true as const, ...(onlyHarm(d) && { harm: true as const }), voice_notes: { batch_id: d.batchId }, voice_draft_items: d.items.map(i => ({ id: i.id, student_id: i.studentId, name_unclear: i.nameUnclear, text: i.text, status: 'pending', scope: i.scope ?? 'student', flag_category: i.flag ?? null })) }))].map(d => ({
    ...('here' in d && { here: true as const, ...('harm' in d && { harm: true as const }) }),
    draftId: d.id, batchId: (Array.isArray(d.voice_notes) ? d.voice_notes[0] : d.voice_notes)?.batch_id ?? '',
    items: (d.voice_draft_items ?? []).filter(i => i.status === 'pending').map(i => {
      const scope = i.scope === 'batch' ? 'batch' as const : 'student' as const;
      // Never offered for sending from Today: a safety note, or a note whose child is not settled.
      return { id: i.id, studentId: scope === 'batch' ? null : i.student_id, name: scope === 'batch' ? null : (i.student_id && names.get(i.student_id)) || null, text: i.text, scope,
        sendable: !isSafetyFlag(i.flag_category) && !i.name_unclear && (scope === 'batch' || !!i.student_id) };
    }),
  }));
  const draftKids = Object.fromEntries([...draftRows.map(d => d.batchId), ...forOwner.map(n => n.batch)].map(batch => [batch, [...(inClass.get(batch) ?? [])].map(id => ({ id, name: names.get(id)!, ...(isPaused(batch, id) ? { paused: true } : {}) }))]));
  const course = courseOf(facts), read = now.toISOString();
  // Only into the rows of this read: what was read after it knows better. After a failure the last known facts stay, as remembered; where nothing was known it is now said that it could not be read.
  if (!inTime) teaching.then(f => input.later!(rows => { if (rows.teach.now !== read) return rows; const { courseUnknown: _, ...rest } = rows, now = courseOf(f); return { ...rest, courseSince: now.courseSince, ...(now.courseUnknown ? { courseUnknown: true } : {}), teach: { ...without(rows.teach), ...f } }; }), () => input.later!(rows => { if (rows.teach.now !== read || !(rows.teach as TeachFacts).waits) return rows; const { waits: _, ...teach } = rows.teach as TodayRows['teach'] & TeachFacts; return { ...rows, teach }; }));
  return { timezone, batches: b, sessions: s, studentCount: kids.length, studentNames: kids.slice(0, 6).map(k => k.name),
    batchStudents: Object.fromEntries([...inClass].map(([id, set]) => [id, [...set].filter(k => !isPaused(id, k)).length])), courseSince: course.courseSince, ...(course.courseUnknown ? { courseUnknown: true } : {}), runs: classRuns, drafts: draftRows, draftKids, everyone: known.map(k => ({ id: k.id, name: k.name, ...(k.archived_at ? { left: true } : {}) })), lastFeedbackAt: sent?.[0]?.recorded_at ?? null, ...(sent ? { feedbackBy: Object.fromEntries([...sent].reverse().map(o => [o.batch_id, o.recorded_at])) } : {}), lastSeenAt,
    marks: perClass(attended), present: perClass(attended.filter(m => m.status === 'present' || m.status === 'late')), saved: perChild(attended),
    teach: { timezone, academy: academyId, since, now: read, ...(style ? { style } : {}), batches: b, students: kids.map(k => ({ id: k.id, age_years: k.age_years ?? null, archived_at: null })), enrolments: joined, sessions: dates, ...facts }, about, staff, ...(forOwner.length ? { forOwner } : {}), ...(team ? { team } : teamUnknown ? { teamUnknown } : {}) };
}
