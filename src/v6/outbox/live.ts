// The one outbox of this app, wired to the phone, the account and the network. No screen here.
import { AppState, Platform } from 'react-native';
import { supabase } from '../../auth/client';
import type { ClassSession, Marks } from '../../classes/model';
import { isOnline } from '../../ui/useOnline';
import { attendanceItem, createAttendanceSender, type AttendanceData, type AttendanceIO } from './attendance';
import { captureItem, createCaptureSender, type CaptureData, type CaptureSaved } from './capture';
import { createOutbox, joinStores, type Item, type Sender, type Store } from './outbox';
import { createPlanSender, planItem, type PlanData, type PlanIO } from './plan';
import { createReviewSender, joinReviews, reviewItem, type ReviewData, type ReviewIO, type SavedNow } from './review';
import { createStudentsSender, studentsItem, type Kid, type StudentsData, type StudentsIO } from './students';
import { seen } from '../shell/seen';
import { marked } from '../today/marked';
import type { TodayRows } from '../today/model';
import { createTickSender, tickItem, type TickData } from './ticks';

export const OUTBOX_KEY = 'parentplus.outbox.v1'; // one fixed name with the coach inside, so signing out can remove it without knowing who was there
const WEB = Platform.OS === 'web';
/** The line after 'kept'. What waits outlives the page, whatever becomes of the sign-in (10-V6.6-CHANGES 4.7, QA-DEF-15068). */
export const KEPT = () => (online() ? 'outbox.kept-trying' as const : 'outbox.kept' as const);
/** The browser's local storage, never one tab's own: until QA-DEF-15068 production kept it there, and a closed page took it along. What still lies there is read with the rest and leaves only when the first write has put it here. */
const web: Store = {
  read: async () => joinStores(globalThis.localStorage.getItem(OUTBOX_KEY), globalThis.sessionStorage.getItem(OUTBOX_KEY)),
  write: async v => { globalThis.localStorage.setItem(OUTBOX_KEY, v); globalThis.sessionStorage.removeItem(OUTBOX_KEY); },
  remove: async () => { globalThis.localStorage.removeItem(OUTBOX_KEY); globalThis.sessionStorage.removeItem(OUTBOX_KEY); },
};
/** Loaded on a phone only: the web has no secure store. */
const phone = async () => (await import('../../deviceStorage')).deviceStorage;
const store: Store = WEB
  ? web
  : { read: async () => (await phone()).getItem(OUTBOX_KEY), write: async v => { await (await phone()).setItem(OUTBOX_KEY, v); }, remove: async () => { await (await phone()).removeItem(OUTBOX_KEY); } };

const queues = new Map<string, Promise<unknown>>();
/** A tab the browser put to sleep can hold the sending for ever: after this long the work counts as kept, and is tried again. Longer than one request may take (requestBudget.ts). */
const TURN_MS = 20_000;
/** The browser's locks reach over tabs; a phone has one app. */
const lock = <T,>(name: string, work: () => Promise<T>): Promise<T> => {
  const locks = WEB ? globalThis.navigator?.locks : undefined;
  if (locks) {
    if (name === 'write') return locks.request(`${OUTBOX_KEY}.${name}`, work) as Promise<T>;
    const wait = new AbortController(), timer = setTimeout(() => wait.abort(), TURN_MS);
    return (locks.request(`${OUTBOX_KEY}.${name}`, { signal: wait.signal }, () => { clearTimeout(timer); return work(); }) as Promise<T>).finally(() => clearTimeout(timer));
  }
  const run = (queues.get(name) ?? Promise.resolve()).then(work); queues.set(name, run.catch(() => undefined)); return run;
};
const online = () => isOnline(typeof navigator === 'undefined' ? undefined : navigator);
const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };
// The services that write are fetched with the first thing to send: signing in needs the queue, not them (QA-DEF-1101). Without a connection nothing is sent, and a file that does not come is no answer: the work stays and is tried again.
const classes = () => import('../../classes/service'), roster = () => import('../../roster/service'), teaching = () => import('../../teaching');
const students: StudentsIO = {
  save: async (academy, kid, batch) => (await roster()).saveStudent(academy, { id: kid.id, name: kid.name, age: '', guardian: '', email: '', phone: '', batches: batch ? [batch] : [] }),
  have: async (academy, ids) => { const r = await client().from('students').select('id').eq('academy_id', academy).in('id', ids); if (r.error) throw r.error; const there = new Set((r.data as { id: string }[]).map(s => s.id)); return ids.filter(id => there.has(id)); },
};
const plans: PlanIO = {
  read: async session => { const r = await client().from('session_plans').select('version,plan').eq('session_id', session).maybeSingle(); if (r.error) throw r.error; return r.data as { version: number; plan: unknown } | null; },
  save: async (d, read) => (await teaching()).savePlanOver(client(), { ...d.plan, batchId: d.batch, sessionId: d.session }, read),
};
const reviews: ReviewIO = {
  save: async (d, revision) => { const r = await client().rpc('save_class_review', { p_review: d.review, p_lines: d.lines, p_skills: d.skills, p_reflections: d.reflections, p_expected_revision: revision }); if (r.error) throw r.error; return r.data as { id: string; revision: number }; },
  read: async session => {
    const me = (await client().auth.getSession()).data.session?.user.id, r = await client().from('class_reviews').select('id,revision,aim,pace,class_notes(id),coach_reflections(id)').eq('session_id', session).eq('coach_id', me ?? '').maybeSingle(); if (r.error) throw r.error;
    const now = r.data as (Omit<SavedNow, 'lines'> & { class_notes: { id: string }[]; coach_reflections: { id: string }[] }) | null; return now && { id: now.id, revision: now.revision, aim: now.aim, pace: now.pace, lines: [...now.class_notes, ...now.coach_reflections].map(n => n.id) };
  },
};
/** Told of every tick the server did not take, also one that had waited. */
const hearLost = new Set<(d: TickData) => void>();
export const onLostTick = (h: (d: TickData) => void) => { hearLost.add(h); return () => { hearLost.delete(h); }; };
const lostTicks = new Map<string, unknown>(), tickOf = (d: TickData) => `${d.session} ${d.activity.key}`;
const ticks = createTickSender(async d => { const r = await client().rpc('set_activity_done', { p_session: d.session, p_activity: d.activity.key, p_name: d.activity.name, p_done: d.done }); if (r.error) throw r.error; }, (d, error) => { lostTicks.set(tickOf(d), error); hearLost.forEach(h => h(d)); });
/** What became of a recording whose Save is still waiting for the answer. */
const captured = new Map<string, CaptureSaved>();
const saveCapture = async (d: CaptureData) => { const r = await client().rpc('save_capture', { p_capture: d.capture, p_lines: d.lines, p_skills: d.skills, p_reflections: d.reflections }); if (r.error) throw r.error; return r.data as CaptureSaved; };
/** Once the server has the marks, now or after they waited, the Home of before has them too. */
const homeHas: NonNullable<AttendanceIO['saved']> = (academy, session, marks) => seen.change<TodayRows>(`today ${academy} `, r => marked(r, session, marks));
export const outbox = createOutbox({
  store, lock, online, user: async () => (await supabase?.auth?.getSession?.())?.data.session?.user.id ?? null,
  senders: { attendance: createAttendanceSender({ first: async (...a) => (await classes()).saveAttendance(...a), correct: async (...a) => (await classes()).correctAttendance(...a), read: async (...a) => (await classes()).loadAttendance(...a), saved: homeHas }) as Sender, students: createStudentsSender(students) as Sender, plan: createPlanSender(plans) as Sender, review: createReviewSender(reviews) as Sender, tick: ticks as Sender, capture: createCaptureSender(saveCapture, (id, how) => captured.set(id, how)) as Sender },
});

const WAITS = [5_000, 15_000, 30_000, 60_000];
/** Runs while a coach is signed in: sends when the app opens, comes back to the front or gets its connection back, and tries again while a try got no answer. */
export function startOutbox(owner: string): () => void {
  let live = true, tries = 0, busy = false, timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => { clearTimeout(timer); timer = undefined; };
  const plan = () => { if (!live || busy) return; if (!outbox.state().stuck) { stop(); tries = 0; } else timer ??= setTimeout(go, WAITS[Math.min(tries++, WAITS.length - 1)]); };
  function go() { stop(); busy = true; void outbox.flush().then(() => { busy = false; plan(); }); }
  const back = () => { tries = 0; go(); }, other = (e: StorageEvent) => { if (e.key === OUTBOX_KEY || e.key === null) void outbox.refresh(owner).catch(() => undefined); };
  void outbox.refresh(owner).catch(() => undefined).then(go);
  const quiet = outbox.subscribe(plan), app = AppState.addEventListener('change', s => { if (s === 'active') back(); });
  if (WEB) { window.addEventListener('online', back); window.addEventListener('storage', other); }
  return () => { live = false; stop(); quiet(); app.remove(); if (WEB) { window.removeEventListener('online', back); window.removeEventListener('storage', other); } };
}

/** Saves attendance, or keeps it on the phone until it can be. Throws the server's refusal. */
export const keepAttendance = (a: { owner: string; academy: string; session: ClassSession; want: Marks; reason?: string; note: string }) => outbox.keep(attendanceItem(a));
/** The coach has the class in front of them, or knows it is gone: what was refused about it need not be told, or kept, any more. */
export async function seenAttendance(owner: string, session: string) { const i = await outbox.find('attendance', session, owner); if (i?.refused && !i.told) await outbox.told(i.id); }
export async function dropAttendance(owner: string, session: string) { const i = await outbox.find('attendance', session, owner); if (i?.refused) await outbox.drop(i.id); }
/** Marks of a class that are on this phone and not on the server. */
export async function queuedAttendance(owner: string, academy: string, session: string): Promise<{ marks: Marks; state: 'waiting' | 'refused' } | null> {
  const i = await outbox.find('attendance', session, owner) as Item<AttendanceData> | null;
  return i && i.academy === academy ? { marks: i.data.want, state: i.refused ? 'refused' : 'waiting' } : null;
}

/** Marks of every class of this academy that wait on this phone, by class. Refused ones wait no longer. */
export async function waitingAttendance(owner: string, academy: string): Promise<Record<string, Marks>> {
  return Object.fromEntries((await outbox.all('attendance', owner) as Item<AttendanceData>[]).filter(i => !i.refused && i.academy === academy).map(i => [i.key, i.data.want]));
}

/** Adds children, or keeps their names on the phone until it can. A refusal carries `left`: the ones not saved. */
export const keepStudents = (a: { owner: string; academy: string; kids: Kid[]; batch: string | null }) => outbox.keep(studentsItem(a));
/** Names the server refused later, back for the coach to correct. They leave the phone's queue here. */
export async function refusedStudents(owner: string, academy: string): Promise<Kid[]> {
  const mine = (await outbox.all('students', owner) as Item<StudentsData>[]).filter(i => i.refused && i.academy === academy); for (const i of mine) await outbox.drop(i.id); return mine.flatMap(i => i.data.kids);
}
export const keepPlan = (a: { owner: string; academy: string } & PlanData) => outbox.keep(planItem(a));
/** The words of a plan on the phone, before its lesson is looked up. */
export const holdPlan = (a: { owner: string; academy: string } & PlanData) => outbox.hold(planItem(a));
export const replacePlan = (held: string, a: { owner: string; academy: string } & PlanData) => outbox.replace(held, planItem(a));
export async function queuedPlan(owner: string, academy: string, session: string): Promise<(PlanData & { state: 'waiting' | 'refused' }) | null> {
  const i = await outbox.find('plan', session, owner) as Item<PlanData> | null; return i && i.academy === academy ? { ...i.data, state: i.refused ? 'refused' : 'waiting' } : null;
}
export async function dropPlan(owner: string, session: string) { const i = await outbox.find('plan', session, owner); if (i?.refused) await outbox.drop(i.id); }

/** Saves a class review, or keeps it on the phone until it can be. What is still here for the same class, waiting or refused, is joined with it and never lost. `took`: the screen has shown the refused words to the coach, so what it gives now is all of it.
 *  Throws the server's refusal, with its hint. */
export const keepReview = ({ owner, academy, took = false, ...data }: { owner: string; academy: string; took?: boolean } & ReviewData): Promise<'saved' | 'kept'> => outbox.keep(reviewItem({ owner, academy, ...data }), took ? (old, more, refused) => (refused ? more : joinReviews(old, more)) : joinReviews);
/** `why`: the hint of the refusal, such as changed, deleted, access. */
export type QueuedReview = ReviewData & { state: 'waiting' | 'refused'; why?: string | null };
/** A review that is on this phone and not on the server. Refused: another phone saved first, or the class is no longer this coach's. */
export async function queuedReview(owner: string, academy: string, session: string): Promise<QueuedReview | null> { return (await queuedReviews(owner, academy)).find(r => r.review.session === session) ?? null; }
export async function queuedReviews(owner: string, academy: string): Promise<QueuedReview[]> { return (await outbox.all('review', owner) as Item<ReviewData>[]).filter(i => i.academy === academy).map(i => ({ ...i.data, state: i.refused ? 'refused' as const : 'waiting' as const, why: i.why ?? null })); }
export async function dropReview(owner: string, session: string) { const i = await outbox.find('review', session, owner); if (i?.refused) await outbox.drop(i.id); }

/** "We did it" beside an activity. 'kept': it goes by itself later. false: the server did not take it, and nothing is kept. */
export async function keepTick(a: { owner: string; academy: string } & TickData): Promise<'saved' | 'kept' | false> {
  lostTicks.delete(tickOf(a)); const end = await outbox.keep(tickItem(a)); return lostTicks.delete(tickOf(a)) ? false : end;
}
/** This coach's own ticks of one class date. null: this server does not know them yet. */
export async function savedTicks(owner: string, session: string): Promise<string[] | null> {
  const r = await client().from('class_activity_ticks').select('activity_key').eq('session_id', session).eq('coach_id', owner); if (r.error) { if (['42P01', 'PGRST205'].includes(String(r.error.code))) return null; throw r.error; } return ((r.data ?? []) as { activity_key: string }[]).map(x => x.activity_key);
}
export const queuedTicks = async (owner: string): Promise<Item<TickData>[]> => await outbox.all('tick', owner) as Item<TickData>[];
/** Saves one recording of Record anything, or keeps its words on the phone until it can be. Throws the server's refusal, with its hint; nothing is kept then. */
export async function keepCapture(a: { owner: string; academy: string } & CaptureData): Promise<{ how: 'saved'; state: CaptureSaved['state'] } | { how: 'kept' }> {
  const id = a.capture.id; try { return (await outbox.keep(captureItem(a))) === 'saved' ? { how: 'saved', state: captured.get(id)?.state ?? 'alone' } : { how: 'kept' }; } finally { captured.delete(id); }
}
/** What became of a recording that waited; null: it still waits, or nothing is known of it. */
export async function captureLater(owner: string, id: string): Promise<{ how: 'saved'; state: CaptureSaved['state'] } | { how: 'refused'; hint: string } | null> {
  const i = await outbox.find('capture', id, owner); if (i) return i.refused ? { how: 'refused', hint: (i.data as CaptureData).hint ?? '' } : null; const end = captured.get(id); return end ? { how: 'saved', state: end.state } : null;
}
/** Recordings that are on this phone and not on the server, oldest first. Refused: the coach is asked what to do with the words. */
export async function queuedCaptures(owner: string, academy: string): Promise<(CaptureData & { state: 'waiting' | 'refused' })[]> { return (await outbox.all('capture', owner) as Item<CaptureData>[]).filter(i => i.academy === academy).map(i => ({ ...i.data, state: i.refused ? 'refused' as const : 'waiting' as const })); }
export async function dropCapture(owner: string, id: string) { const i = await outbox.find('capture', id, owner); if (i) await outbox.drop(i.id); }
/** A recording the server refused, sent once more, as it was or with the words alone. Only when that is saved does the refused one leave this phone. Needs a connection; throws otherwise. */
export async function resendCapture(owner: string, id: string, data: CaptureData): Promise<void> { await saveCapture(data); await dropCapture(owner, id); }
