// What the class review knows about its class: the children, the activities of the plan, the words of the lesson, the course's week, and what was kept before.
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../auth/client';
import { localParts } from '../../classes/model';
import { useOnline } from '../../ui/useOnline';
import { activitiesOf } from '../classes/activities';
import { courseOf } from '../classes/course';
import { useClassFacts, useLesson } from '../classes/lesson';
import { classesOf, type ClassRows, type OneClass } from '../classes/model';
import { useClasses } from '../classes/useClasses';
import { ownRow, useMemory, waitingReviews, type Memory } from '../memory';
import { fromToday } from '../record/check/around';
import { seen } from '../shell/seen';
import type { ClassRef } from '../shell/sheets';
import { todayKey, type TodayRows } from '../today/model';
import type { DraftFacts, ReviewClass } from './draft';
import { whyNone, type None } from './none';

export type ReviewWorld = { /** null: there is no class to review. undefined: still reading. */ about: ReviewClass | null | undefined; /** What is said when there is none. */ none: None | null; facts: DraftFacts; /** The words of the lesson and its stages are there. */ ready: boolean; failed: boolean; again: () => void; memory: Memory; timeZone: string; academy: string; owner: string; away: ReadonlySet<string> };
const refOf = (c: OneClass): ReviewClass => ({ session: c.id, batch: c.batchId, name: c.name, startsAt: c.session.starts_at, endsAt: c.session.ends_at });
/** Of the coach's own classes, never one another coach teaches (QA-DEF-15085): the class running now, else the one just finished or the last without a review, else the last that is over (10-V6.6-CHANGES 4.1). */
export function classToReview(all: readonly OneClass[], rows: Memory['rows'], now: Date): OneClass | null {
  const held = all.filter(c => !c.cancelled && !c.others), running = held.find(c => c.running) ?? held.find(c => c.begun && !c.over); if (running) return running;
  const over = held.filter(c => c.over).map(c => ({ ...c, endsAt: c.session.ends_at })); return waitingReviews(over, rows, now)[0] ?? over.sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt))[0] ?? null;
}
/** Without a connection the memory, the saved lesson and who was there take seconds to give up: the review opens without them, as the check step does. */
const CUT_MS = 600;
/** The classes, or what Home knows of them, in memory, when they cannot be read (15042). `rows` null: Home knows nothing either. */
function useHome(data: ReturnType<typeof useClasses>, online: boolean): { key: string; rows: ClassRows | null } | null {
  const { key, academyId, timezone } = data, missing = !data.rows && (data.failed || !online), [home, setHome] = useState<{ key: string; rows: ClassRows | null } | null>(null);
  useEffect(() => { if (!missing || !academyId) return; let live = true; void seen.read<TodayRows>(todayKey(academyId, timezone), () => Promise.reject(new TypeError('Failed to fetch'))).then(fromToday).catch(() => null).then(rows => { if (live) setHome({ key, rows }); }); return () => { live = false; }; }, [missing, academyId, timezone, key]);
  return home?.key === key ? home : null;
}
export function useReview(ask: ClassRef | undefined): ReviewWorld {
  const data = useClasses(), online = useOnline(), home = useHome(data, online), read = useMemory(null, true), rows = data.rows ?? home?.rows ?? null;
  const [cut, setCut] = useState(false); useEffect(() => { if (online) { setCut(false); return; } const timer = setTimeout(() => setCut(true), CUT_MS); return () => clearTimeout(timer); }, [online]);
  const memory: Memory = cut && !read.days && !read.failed ? { ...read, failed: true } : read, all = useMemo(() => (rows ? classesOf(rows, data.now) : null), [rows, data.now]);
  /** Home knows only the classes around today: one that is not among them is not gone, it cannot be read now. */ const unread = !data.rows && !!home && (!home.rows || (!!ask && !all?.some(c => c.id === ask.sessionId)));
  const one = useMemo(() => (!all || (!ask && !memory.days && !memory.failed) ? undefined : ask ? all.find(c => c.id === ask.sessionId) ?? null : classToReview(all, memory.rows, data.now)), [all, ask, memory.days, memory.failed, memory.rows, data.now]);
  /** There is a class to review, but not known whose: that is no "none" (P413, B1). */ const unsure = !ask && one === null && !!rows && !rows.theirs && !!classToReview(all!.map(c => ({ ...c, others: false })), memory.rows, data.now);
  // A class further back than the screens of Classes read: what was kept of it says when it was.
  const old = ask && one === null ? ownRow(memory.rows, ask.sessionId) : null, about = one ? refOf(one) : one === undefined ? undefined : old ? { session: old.session_id, batch: old.batch_id, name: old.class_name, startsAt: old.starts_at, endsAt: old.ends_at } : unread || unsure || (ask && !memory.days && !memory.failed) ? undefined : null;
  const lesson = useLesson(one ?? null, rows?.teach), f = useClassFacts(rows?.teach, one?.session ?? null), own = about ? ownRow(memory.rows, about.session) : null;
  const facts = useMemo((): DraftFacts => {
    const known = rows?.students ?? [], date = about && rows ? localParts(about.startsAt, rows.timezone).date : '';
    const ids = new Set(one ? one.students.map(s => s.id) : about && rows ? rows.enrolments.filter(e => e.batch_id === about.batch && e.starts_on <= date && (!e.ends_on || e.ends_on >= date)).map(e => e.student_id) : []);
    const person = (s: { id: string; name: string }) => ({ id: s.id, name: s.name }), at = about && rows?.teach ? courseOf(rows.teach, about.batch, new Date(about.startsAt)) : null, plan = lesson.plan;
    return { children: known.filter(s => ids.has(s.id)).map(person), everyone: known.filter(s => !ids.has(s.id)).map(person), activities: one ? activitiesOf(plan, lesson.pack).map(({ key, name }) => ({ key, name })) : [], done: (own?.done ?? []).map(d => d.key), skills: (plan?.observe ?? []).map(s => s.charAt(0).toLocaleUpperCase() + s.slice(1)), pack: lesson.pack?.code ?? plan?.pack ?? 'general', topic: plan?.title || null, course: f.course || null, month: at ? at.block + 1 : 1, week: at ? at.week : (f.week % 4) + 1, lesson: plan?.title || null };
  }, [rows, about?.session, one, lesson.plan, lesson.pack, own, f]); // eslint-disable-line react-hooks/exhaustive-deps -- `about` is made anew each time; its class is what counts
  const session = about?.session ?? '', [away, setAway] = useState<ReadonlySet<string>>(NOBODY), academy = data.academyId;
  useEffect(() => {
    setAway(NOBODY); if (!session || !academy || !supabase) return; let live = true;
    void supabase.from('attendance').select('student_id,status').eq('academy_id', academy).eq('session_id', session).then(r => { if (live && !r.error) setAway(new Set((r.data as { student_id: string; status: string }[]).filter(a => a.status !== 'present' && a.status !== 'late').map(a => a.student_id))); });
    return () => { live = false; };
  }, [academy, session]);
  const none = about === null ? whyNone(rows?.batches ?? [], !!ask, data) : null;
  return { about, none, facts, ready: one === null || lesson.ready || cut, failed: (unread || unsure) && !about, again: () => { data.reload(); memory.again(); }, memory, timeZone: data.timezone, academy, owner: data.userId, away };
}
const NOBODY: ReadonlySet<string> = new Set();
