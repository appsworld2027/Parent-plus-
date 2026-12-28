// The class around a recording, read for the signed-in coach: its children, activities and skills, and what the parents answered. A class that is not named is the one of 10-V6.6-CHANGES 4.1. Rules in around.ts.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../auth/client';
import { appRole } from '../../../auth/role';
import { useAuth } from '../../../auth/AuthProvider';
import { loadAttendance } from '../../../classes/service';
import type { Marks } from '../../../classes/model';
import type { MediaAgreementRow } from '../../../contracts/classReview';
import { useLook } from '../../../ui/v6/look';
import { activitiesOf, buildsOf } from '../../classes/activities';
import { useLesson } from '../../classes/lesson';
import { classesOf } from '../../classes/model';
import { useClasses } from '../../classes/useClasses';
import { ownRow, useMemory } from '../../memory';
import type { KnownChild } from '../../memory/names';
import type { ClassDay } from '../../memory/rules';
import { seen, useReturned } from '../../shell/seen';
import type { RecordAsk } from '../../shell/sheets';
import { tellApart } from '../../students/model';
import { agreementOf, askedClass, defaultClass, inOrder } from './around';
import type { Agreement, Around } from './types';

const loadAgreements = async (academy: string, session: string | null): Promise<MediaAgreementRow[]> => { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc('class_media_agreements', { p_academy: academy, p_session: session }); if (r.error) throw r.error; return (r.data ?? []) as MediaAgreementRow[]; };
export type AroundRead = {
  /** null while the class is read. `failed`: it could not be, and the recording can still be kept under Others. */ around: Around | null; failed: boolean; agreement: (mode: 'photo' | 'video') => (student: string) => Agreement; aiAgreed: (student: string) => boolean;
  /** The memory, read again after a save. */ days: ClassDay[] | null; everyone: KnownChild[]; academy: string; owner: string; timezone: string; course: { subject: string; theme: string; coach: string };
};
export function useAround(ask: Pick<RecordAsk, 'back'> & { class?: RecordAsk['class'] | null }): AroundRead {
  const { t, coach } = useLook(), auth = useAuth(), read = useClasses(), memory = useMemory(null), returned = useReturned(), { rows, now, timezone, academyId: academy, userId: owner } = read;
  const classes = useMemo(() => (rows ? classesOf(rows, now) : []), [rows, now]), known = !!memory.days || memory.failed;
  // Chosen once: the minute that ends a class must not move a recording to another one while the coach writes about it.
  const [chosen, setChosen] = useState<string | null | undefined>(() => askedClass(ask));
  useEffect(() => { if (chosen === undefined && rows && known) setChosen(defaultClass(classes, memory.rows, now, timezone)?.id ?? null); }, [chosen, rows, known, classes, memory.rows, now, timezone]);
  const c = classes.find(x => x.id === chosen) ?? null, session = c?.id ?? null, lesson = useLesson(c && { id: c.id, batchId: c.batchId, session: c.session }, rows?.teach);
  const [marks, setMarks] = useState<{ id: string; marks: Marks } | null>(null), [answers, setAnswers] = useState<{ id: string | null; rows: MediaAgreementRow[] | null } | null>(null);
  useEffect(() => { if (!session || !academy) return; let live = true; void seen.read(`attendance ${academy} ${session}`, () => loadAttendance(academy, session)).then(a => a.marks, () => ({})).then(m => { if (live) setMarks({ id: session, marks: m }); }); return () => { live = false; }; }, [academy, session]);
  useEffect(() => { if (chosen === undefined || !academy) return; let live = true; void seen.read(`agreements ${academy} ${session}`, () => loadAgreements(academy, session)).catch(() => null).then(rows => { if (live) setAnswers({ id: session, rows }); }); return () => { live = false; }; }, [academy, session, chosen, returned]);

  const said = answers?.id === session ? answers.rows : null, there = marks?.id === session ? marks.marks : null, { pack, plan } = lesson, failed = read.failed;
  const around = useMemo<Around | null>(() => {
    if (failed) return { class: null, kids: [], activities: [], skills: [], pack: null, fromReview: !!ask.back };
    if (!rows || chosen === undefined || (c && (!there || (!lesson.ready && !lesson.failed)))) return null;
    const shown = tellApart(rows, { today: read.today, timezone }, t), all = c ? c.students : rows.students.filter(s => !s.archived_at && rows.enrolments.some(e => e.student_id === s.id && !e.ends_on && rows.batches.some(b => b.id === e.batch_id && !b.archived_at)));
    return { class: c && { sessionId: c.id, batchId: c.batchId, name: c.name, startsAt: c.session.starts_at, reviewed: !!ownRow(memory.rows, c.id)?.review }, kids: inOrder(all, there ?? {}).map(k => ({ id: k.id, name: k.name, shown: shown(k.id) })), activities: activitiesOf(plan, pack).map(a => ({ key: a.key, name: a.name })), skills: buildsOf(plan), pack: plan?.pack ?? null, fromReview: !!ask.back };
  }, [failed, rows, chosen, c, there, lesson.ready, lesson.failed, read.today, timezone, t, memory.rows, plan, pack, ask.back]);
  return {
    around, failed, days: memory.days, academy, owner, timezone, everyone: useMemo(() => (rows?.students ?? []).map(s => ({ id: s.id, name: s.name, ...(s.archived_at && { left: true }) })), [rows]),
    agreement: useCallback(mode => student => agreementOf(said, mode, student), [said]), aiAgreed: useCallback(student => !!said?.find(r => r.student_id === student)?.ai_notes, [said]),
    course: { subject: coach.subjectName, theme: plan?.title ?? '', coach: coach.name },
  };
}
/** Only the academy's owner may share a picture (V6-GAP-26). */
export const useOwns = () => appRole(useAuth().academy) === 'Owner';
