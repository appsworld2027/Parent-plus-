// Pause and resume, a planned last class date, and a transfer for ONE child, moved unchanged from RosterScreen so the V6 screen follows the same rules.
import { useEffect, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { endDateProblem, leaveMessage } from './lifecycle';
import type { Batch, Enrolment, Roster, Student } from './model';
import { pauseFailure, pauseMessage, pauseProblem, resumeFailure, resumeMessage } from './pauses';
import { addBatchStudents, endEnrolment, pauseEnrolment, resumeEnrolment, rosterFailure } from './service';
import type { RosterData, Say } from './useRosterData';

/** The child has a place in that batch: now, or from a later day. One whose last day has passed may come back (supabase/candidates/202612231980_v6_back_and_paused.sql). */
export const hasPlace = (data: Roster | null | undefined, student: string, batch: string, today: string): boolean => !!data?.enrolments.some(e=>e.student_id===student&&e.batch_id===batch&&(!e.ends_on||e.ends_on>=today));
/** The child's batches today, where a transfer can go, and the batches it cannot go to because the child already has a place there from a later day. */
export function enrolmentsOf(data: Roster | null, profile: Student | undefined, today: string): { enrolments: { enrolment: Enrolment; batch: Batch }[]; targets: Batch[]; skipped: Batch[] } {
  const batches = data?.batches.filter(b => !b.archived_at) ?? [];
  const profileEnrolments = profile ? (data?.enrolments.filter(e=>e.student_id===profile.id&&e.starts_on<=today&&(!e.ends_on||e.ends_on>=today)).flatMap(e=>{const batch=data.batches.find(b=>b.id===e.batch_id);return batch?[{enrolment:e,batch}]:[];})??[]) : [];
  const taken = (batch: Batch) => !!profile && hasPlace(data, profile.id, batch.id, today);
  const transferTargets = profile ? batches.filter(batch=>!taken(batch)) : [];
  const transferSkipped = profile ? batches.filter(batch=>taken(batch)&&!profileEnrolments.some(x=>x.batch.id===batch.id)) : [];
  return { enrolments: profileEnrolments, targets: transferTargets, skipped: transferSkipped };
}
/** `student`: whose page is open. */
export function useEnrolment({ academy, today, student: profileId, roster, setError, setNotice }: { academy: string; today: string; student: string | null; roster: RosterData; setError: Say; setNotice: Say }) {
  const { data, setData, reload, busy, setBusy, writeLock, lockedWrite } = roster;
  const [pausing, setPausing] = useState<{ batch: Batch; from: string; until: string } | null>(null);
  const [transferring, setTransferring] = useState<Batch | null>(null);
  const [leaving, setLeaving] = useState<{ batch: Batch; date: string } | null>(null);
  // QA-DEF-2006: a Pause, Leave or Transfer form belongs to one child; opening another child (or none) closes it.
  useEffect(() => { setPausing(null); setLeaving(null); setTransferring(null); }, [profileId]);
  // QA-DEF-2007: undo a planned leave date (today or later). end_enrolment(null) clears it; the server refuses a past date.
  async function undoLeave(student: Student, batch: Batch) {
    await lockedWrite(async () => { await endEnrolment(student.id, batch.id, null); return () => setNotice(`${student.name} stays in ${batch.name}. The planned leave date was removed.`); },
      failure => {
        const code = failure && typeof failure === 'object' && 'code' in failure ? String(failure.code) : '';
        setError(code === '22023' ? 'This leave date can no longer be undone: it is already in the past. Reload the profile to see the current enrolment.' : rosterFailure(failure, 'Undoing the leave date could not be confirmed. Reload the profile, then retry.'));
      });
  }
  // P5-4: end ONE enrolment. The student, other batches and earlier attendance are untouched.
  async function confirmLeave(student: Student) {
    if (!leaving || busy || writeLock.current) return;
    const enrolment = data?.enrolments.find(e => e.student_id === student.id && e.batch_id === leaving.batch.id);
    const date = leaving.date.trim(), problem = enrolment ? endDateProblem(date, enrolment, today) : 'This student is not in that batch.';
    if (problem) { setError(problem); return; }
    const batch = leaving.batch;
    await lockedWrite(async () => { await endEnrolment(student.id, batch.id, date); setLeaving(null); return () => setNotice(leaveMessage(batch.name, student.name, date, today)); },
      failure => {
        const code = failure && typeof failure === 'object' && 'code' in failure ? String(failure.code) : '';
        setError(code === '22023' ? 'That date is not allowed: it may be before the student joined, or the student already has attendance after it. Choose a later date.' : rosterFailure(failure, 'Leaving the batch could not be confirmed. Reload the profile, then retry.'));
      });
  }

  // V3 3.2-F5: pause or resume ONE enrolment. The child stays enrolled; attendance and fees skip the paused days. Nothing is deleted.
  async function confirmPause(student: Student) {
    if (!pausing || busy || writeLock.current) return;
    const enrolment = data?.enrolments.find(e => e.student_id === student.id && e.batch_id === pausing.batch.id);
    const problem = enrolment ? pauseProblem(pausing.from, pausing.until, enrolment, today, data?.pauses) : 'This student is not in that batch.';
    if (problem) { setError(problem); return; }
    const from = pausing.from.trim() || today, until = pausing.until.trim(), batch = pausing.batch;
    await lockedWrite(async () => { const pauseId = await pauseEnrolment(student.id, batch.id, from, until || null); if (enrolment?.id) { const enrolmentId = enrolment.id; setData(cur => cur ? { ...cur, pauses: [...(cur.pauses ?? []), { id: pauseId || randomUUID(), enrolment_id: enrolmentId, paused_from: from, paused_until: until || null, cancelled_at: null }] } : cur); } setPausing(null); return () => setNotice(pauseMessage(student.name, batch.name, from, until, today)); },
      failure => setError(pauseFailure(failure) ?? rosterFailure(failure, 'Pausing could not be confirmed. Reload the profile, then retry.')));
  }
  async function confirmResume(student: Student, batch: Batch) {
    const enrolment = data?.enrolments.find(e => e.student_id === student.id && e.batch_id === batch.id && !e.ends_on);
    await lockedWrite(async () => { await resumeEnrolment(student.id, batch.id); if (enrolment) setData(cur => cur ? { ...cur, pauses: (cur.pauses ?? []).filter(p => p.enrolment_id !== enrolment.id) } : cur); return () => setNotice(resumeMessage(student.name, batch.name)); },
      failure => setError(resumeFailure(failure) ?? rosterFailure(failure, 'Resuming could not be confirmed. Reload the profile, then retry.')));
  }

  // Transfer = join the new batch, then end the old one. Joining first means a failure part-way never leaves the child with no batch.
  async function confirmTransfer(student: Student, from: Batch, to: Batch) {
    if (busy || writeLock.current) return;
    writeLock.current = true; setBusy(true); setError(''); setNotice('');
    let joined = false;
    try { await addBatchStudents(academy, to.id, [student.id]); joined = true; await endEnrolment(student.id, from.id, today); setTransferring(null); await reload(); setNotice(`${student.name} moved from ${from.name} to ${to.name}.`); }
    catch (failure) {
      if (joined) { setTransferring(null); await reload(); setError(`${student.name} is now in both ${from.name} and ${to.name}: joining ${to.name} worked, but leaving ${from.name} could not be confirmed. Use Leave this batch on ${from.name} to finish.`); }
      else setError(rosterFailure(failure, `Moving ${student.name} could not be confirmed. Nothing was changed. Retry safely.`));
    }
    finally { writeLock.current = false; setBusy(false); }
  }
  return { pausing, setPausing, leaving, setLeaving, transferring, setTransferring, undoLeave, confirmLeave, confirmPause, confirmResume, confirmTransfer };
}
