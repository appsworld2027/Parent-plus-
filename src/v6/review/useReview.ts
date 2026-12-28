// What the class review knows about its class: the children, the activities of the plan, the words of the lesson, the course's week, and what was kept before.
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../auth/client';
import { localParts } from '../../classes/model';
import { activitiesOf } from '../classes/activities';
import { courseOf } from '../classes/course';
import { useClassFacts, useLesson } from '../classes/lesson';
import { classesOf, type OneClass } from '../classes/model';
import { useClasses } from '../classes/useClasses';
import { ownRow, useMemory, waitingReviews, type Memory } from '../memory';
import type { ClassRef } from '../shell/sheets';
import type { DraftFacts, ReviewClass } from './draft';

export type ReviewWorld = { /** null: there is no class to review. undefined: still reading. */ about: ReviewClass | null | undefined; facts: DraftFacts; /** The words of the lesson and its stages are there. */ ready: boolean; failed: boolean; again: () => void; memory: Memory; timeZone: string; academy: string; owner: string; away: ReadonlySet<string> };
const refOf = (c: OneClass): ReviewClass => ({ session: c.id, batch: c.batchId, name: c.name, startsAt: c.session.starts_at, endsAt: c.session.ends_at });
/** The class running now, else the one just finished or the last without a review, else the last that is over (10-V6.6-CHANGES 4.1). */
export function classToReview(all: readonly OneClass[], rows: Memory['rows'], now: Date): OneClass | null {
  const held = all.filter(c => !c.cancelled), running = held.find(c => c.running) ?? held.find(c => c.begun && !c.over); if (running) return running;
  const over = held.filter(c => c.over).map(c => ({ ...c, endsAt: c.session.ends_at })); return waitingReviews(over, rows, now)[0] ?? over.sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt))[0] ?? null;
}
export function useReview(ask: ClassRef | undefined): ReviewWorld {
  const data = useClasses(), memory = useMemory(null), rows = data.rows, all = useMemo(() => (rows ? classesOf(rows, data.now) : null), [rows, data.now]);
  const one = useMemo(() => (!all || (!ask && !memory.days && !memory.failed) ? undefined : ask ? all.find(c => c.id === ask.sessionId) ?? null : classToReview(all, memory.rows, data.now)), [all, ask, memory.days, memory.failed, memory.rows, data.now]);
  // A class further back than the screens of Classes read: what was kept of it says when it was.
  const old = ask && one === null ? ownRow(memory.rows, ask.sessionId) : null, about = one ? refOf(one) : one === undefined ? undefined : old ? { session: old.session_id, batch: old.batch_id, name: old.class_name, startsAt: old.starts_at, endsAt: old.ends_at } : ask && !memory.days && !memory.failed ? undefined : null;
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
  return { about, facts, ready: one === null || lesson.ready, failed: data.failed && !rows, again: () => { data.reload(); memory.again(); }, memory, timeZone: data.timezone, academy, owner: data.userId, away };
}
const NOBODY: ReadonlySet<string> = new Set();
