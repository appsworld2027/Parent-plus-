import { prototypeWeight } from '../ui/prototypeTheme';
import { coachColors as c } from '../ui/coachTheme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { randomUUID } from 'expo-crypto';
import type { Batch, BatchDraft, Roster, Student, StudentDraft, Proficiency } from './model';
import { PrototypeIcon } from '../ui/PrototypeIcon';
import { enrolmentDates, formatFee, validateBatch, validateStudent, batchStudents, proficiencyLabels } from './model';
import { summariseStudents, attendanceLine, type StudentSummary } from './studentSummary';
import { loadStudentSignals, addBatchStudents, archiveBatch, archiveStudent, endEnrolment, loadRoster, pauseEnrolment, restoreBatch, resumeEnrolment, restoreStudent, rosterFailure, saveBatch, saveStudent } from './service';
import { currentPause, pauseDetail, pauseFailure, pauseLabel, pauseMessage, pauseProblem, resumeFailure, resumeMessage } from './pauses';
import { archiveBatchFailure, endDateProblem, leaveMessage, restoreBatchFailure, restoreStudentNotice } from './lifecycle';
import { ParentLinkCard } from './ParentLinkCard';
import { loadCoachName } from './coachName';
import { Chip, ConsentCard, ParentConnectionCard, SafetyBanner } from './ProfileCards';
import { RepeatClassesCard } from '../classes/RepeatClassesCard';
import { MakeupCard } from '../classes/MakeupCard';
import { MakeupProposeCard } from '../classes/MakeupProposeCard';
import { AnnounceSendCard } from '../messages/AnnounceSendCard';
import { CoachThread } from '../messages/CoachThread';
import { CheckInCard } from '../checkins/CheckInCard';
import { RescheduleHistoryCard } from '../classes/VenueCards';
import { MonthlyReportCard } from '../reports/MonthlyReportCard';
import { studentPhotoThumbnails } from '../photos/service';
import { SafetyNote } from '../safety/SafetyNote';
import { SafetyBadge, SafetyFlagsNotice, useSafetyFlags } from '../safety/SafetyIndicator';
import { SafetyCardForm } from '../safety/SafetyCardForm';
import { TeachingPathCard } from '../teachingpath/TeachingPathCard';
import { ChildExtras } from '../ui/ChildExtras';
import { loadPath, type KV } from '../teachingpath/store';
import type { TeachingPath } from '../teachingpath/path';
import { stagesForChild } from '../reports/monthlyReport';
import { firstWhatsappPhone, whatsappNumber } from '../outbound/familyWhatsapp';
import { deviceStorage } from '../deviceStorage';
import { ScanRosterScreen, type SavedRosterImport } from '../onboarding/ScanRosterScreen';
import { PhotoControl } from '../photos/PhotoControl';
import { localParts, type ClassDraft } from '../classes/model';
import { saveClass, loadScheduleOverview } from '../classes/service';
import { createRepeats, planWeekdays, DEFAULT_WEEKS } from '../classes/repeat';
import { loadHolidayDates } from '../holidays/rules';
import { supabase } from '../auth/client';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { BatchDetail, type BatchSuggestion, type BatchSetupItem } from './BatchDetail';
import { useFeedbackMessage } from '../ui/ActionFeedback';
import { useShowsOwnerSetup } from '../today/ownerSetup';

function Button({ label, onPress, soft = false, disabled = false }: { label: string; onPress: () => void; soft?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[s.button, soft && s.soft, disabled && { opacity: 0.5 }]}><Text style={[s.buttonText, soft && s.softText]}>{label}</Text></Pressable>;
}
function Field({ label, value, onChange, disabled, kind = 'text', max }: { label: string; value: string; onChange: (value: string) => void; disabled: boolean; kind?: 'text' | 'email' | 'phone' | 'number' | 'money'; max?: number }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
    editable={!disabled} maxLength={max} autoCorrect={false} autoCapitalize={kind === 'email' ? 'none' : 'words'}
    keyboardType={kind === 'email' ? 'email-address' : kind === 'phone' ? 'phone-pad' : kind === 'number' ? 'number-pad' : kind === 'money' ? 'decimal-pad' : 'default'} style={s.input} /></View>;
}

// QA-DEF-4101: a roster load always ends. Each try has a deadline (the shared fetch budget is 15 s per request, but the
// auth lock and paging are outside it); one network-level failure (no server code) is retried once before the
// error with Refresh roster is shown. A server refusal (it has a code) is shown at once.
export const ROSTER_LOAD_DEADLINE_MS = 20_000;
const transient = (failure: unknown) => { const code = typeof failure === 'object' && failure && 'code' in failure ? (failure as { code?: unknown }).code : undefined; return code === undefined || code === null || code === ''; };
function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('Roster load timed out'), { code: '' })), ms); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}
async function loadRosterBounded(academy: string) {
  try { return await withDeadline(loadRoster(academy), ROSTER_LOAD_DEADLINE_MS); }
  catch (failure) { if (!transient(failure)) throw failure; return withDeadline(loadRoster(academy), ROSTER_LOAD_DEADLINE_MS); }
}
export function RosterScreen({ templatePicker, templateTools, repeatTemplates, academy, academyName, timezone = 'Asia/Kolkata', startWithScan = false, startWithBatch = false, initialBatchName = '', openStudentId = null, openBatchId = null, batchSuggestion, onStudentOpened, onScheduleBatch, onLaunchHandled, onDirtyChange, onBusyChange, onViewChange }: { templatePicker?: (p: { disabled: boolean; onPick: (t: { name: string; room: string }) => void }) => React.ReactNode; templateTools?: (b: { id: string; name: string; room: string }) => React.ReactNode; repeatTemplates?: React.ComponentProps<typeof RepeatClassesCard>['templateSlot']; academy: string; academyName?: string; timezone?: string; startWithScan?: boolean; startWithBatch?: boolean; initialBatchName?: string; openStudentId?: string | null; openBatchId?: string | null; batchSuggestion?: (b: { id: string; name: string }) => BatchSuggestion | null; onStudentOpened?: () => void; onScheduleBatch?: (batch: string) => void; onLaunchHandled?: () => void; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; onViewChange: () => void }) {
  const [flagRefresh, setFlagRefresh] = useState(0);
  // QA-DEF-6101: the invitation names the coach (own profile) and the academy, like the Invite screen; '' keeps the "Your coach" fallback.
  const [coachName, setCoachName] = useState('');
  useEffect(() => { let live = true; loadCoachName().then(n => { if (live) setCoachName(n); }, () => { if (live) setCoachName(''); }); return () => { live = false; }; }, []);
  const safety = useSafetyFlags(academy, undefined, flagRefresh); // a saved note bumps flagRefresh so list badges update
  const openedDirectly = useRef(startWithBatch);
  // P119: owner-only roster actions and batch fees are hidden from Coach-role staff (an unknown role counts as Coach). Owner and
  // Admin keep them. Screen tidy only; the database still refuses every owner-only write.
  const ownerTools = useShowsOwnerSetup();
  const [scanOpen,setScanOpen]=useState(startWithScan);
  const [tab, setTab] = useState<'students' | 'batches'>(startWithBatch ? 'batches' : 'students');
  const [photoUrls,setPhotoUrls]=useState<Record<string,string>>({});
  const [data, setData] = useState<Roster | null>(null);
  const [signals, setSignals] = useState<Record<string, StudentSummary>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  // QA-DEF-4101: paginate rendered student rows (50 per step) so large rosters stay responsive.
  const [visibleCount, setVisibleCount] = useState(50);
  const [photoBusy, setPhotoBusy] = useState(false);
  const working = busy || photoBusy;
  // P28 review of #405: after a confirmed write the busy flag is released (the shell is not blocked), but the roster on screen is
  // stale until the refresh lands. `settling` keeps the roster's own action buttons disabled until then, so a second tap cannot
  // send the same write again. It is not reported through onBusyChange.
  const [settling, setSettling] = useState(false);
  const settlingRef = useRef(false);
  const locked = working || settling;
  const [error, setError] = useFeedbackMessage('error', 'Action needs attention');
  const [notice, setNotice] = useFeedbackMessage('success', 'Saved to your workspace');
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [showAllBatches, setShowAllBatches] = useState(false);
  const [studentDraft, setStudentDraft] = useState<StudentDraft | null>(null);
  const [batchDraft, setBatchDraft] = useState<BatchDraft | null>(() => startWithBatch ? { id: randomUUID(), name: initialBatchName.trim().slice(0, 80), room: '', fee: '' } : null);
  const [profileId,setProfileId]=useState<string|null>(null);
  const [profileAddBatch,setProfileAddBatch]=useState(false);
  const [activeBatch, setActiveBatch] = useState<string | null>(null);
  // FB19 C32: the batch page opens secondary tools as their own page (null = the batch page itself).
  const [batchPage, setBatchPage] = useState<null | 'makeup'>(null);
  // FB19 C38: optional class days, start time and length taken when a batch is first built.
  const [timing, setTiming] = useState<{ days: number[]; start: string; minutes: string }>({ days: [], start: '16:00', minutes: '60' });
  // FB19 C29: null = not known (a failed or missing read never marks a batch as not set up).
  const [hasClasses, setHasClasses] = useState<boolean | null>(null);
  const [addingMembers, setAddingMembers] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const writeLock = useRef(false);
  const [pausing, setPausing] = useState<{ batch: Batch; from: string; until: string } | null>(null);
  const today = localParts(new Date().toISOString(), timezone).date;
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<Student | null>(null);
  const [archiveBatchTarget, setArchiveBatchTarget] = useState<Batch | null>(null);
  const [transferring, setTransferring] = useState<Batch | null>(null);
  // QA-DEF-2006: a Pause, Leave or Transfer form belongs to one child; opening another child (or none) closes it.
  useEffect(() => { setPausing(null); setLeaving(null); setTransferring(null); }, [profileId]);
  const [connectionKey, setConnectionKey] = useState(0);
  const [leaving, setLeaving] = useState<{ batch: Batch; date: string } | null>(null);
  // Ignore stale responses after another reload or unmount. This avoids restoring
  // old roster data over a newer save; it does not cancel the network requests.
  const loadVersion = useRef(0);

  const reload = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true); setError('');
    try { const result = await loadRosterBounded(academy); if (loadVersion.current === version) { setData(result); return result; } return null; }
    catch (failure) { if (loadVersion.current === version) setError(rosterFailure(failure, 'Your roster could not be loaded. Check the connection and retry.')); return null; }
    finally { if (loadVersion.current === version) setLoading(false); }
  }, [academy]);
  // Optional row signals; a failed read leaves plain rows (never blocks the roster).
  useEffect(()=>{let on=true;if(data)void loadStudentSignals(academy,today).then(r=>{if(on)setSignals(summariseStudents({...r,enrolmentStudent:Object.fromEntries(data.enrolments.flatMap(e=>e.id?[[e.id,e.student_id]]:[]))}));}).catch(()=>{if(on)setSignals({});});return()=>{on=false;};},[academy,data,today]);
  useEffect(()=>{if(startWithBatch) onLaunchHandled?.();},[startWithBatch,onLaunchHandled]);
  useEffect(()=>{setBatchPage(null);},[activeBatch]);
  useEffect(()=>{if(openBatchId){setTab('batches');setProfileId(null);setAddingMembers(false);setActiveBatch(openBatchId);}},[openBatchId]);
  useEffect(()=>{if(openStudentId){setTab('students');setProfileId(openStudentId);setProfileAddBatch(false);onStudentOpened?.();}},[openStudentId,onStudentOpened]);
  useEffect(()=>{if(startWithScan){setScanOpen(true);onLaunchHandled?.();}},[startWithScan,onLaunchHandled]);
  useEffect(() => { void reload(); return () => { loadVersion.current++; }; }, [reload]);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => { onBusyChange(working); return () => onBusyChange(false); }, [working, onBusyChange]);
  useEffect(onViewChange, [studentDraft?.id, batchDraft?.id, tab, onViewChange]);

  useEffect(()=>{let active=true;setPhotoUrls({});if(data)void studentPhotoThumbnails(academy).then(urls=>{if(active)setPhotoUrls(urls);}).catch(()=>undefined);return()=>{active=false;};},[academy,data]);
  const batches = data?.batches.filter(b => !b.archived_at) ?? [];
  const displayedBatches = data?.batches.filter(batch => showAllBatches || !batch.archived_at) ?? [];
  async function loadAllBatches() {
    setNotice('');
    const fresh = await reload();
    if (fresh) { setShowAllBatches(true); setActiveBatch(null); setNotice('All saved batches loaded for this academy.'); }
  }
  const existingEnrolments = (student: string) => data?.enrolments.filter(e => e.student_id === student).map(e => e.batch_id) ?? [];
  function editStudent(student?: Student, batch?: string) {
    if (!data) return;
    const contact = data.contacts.find(c => c.student_id === student?.id);
    // Allocate an ID once per opened form, not on each Save press. A lost-response
    // retry must address the same student so the server can avoid duplicates.
    setStudentDraft({ id: student?.id ?? randomUUID(), name: student?.name ?? '', age: student?.age_years?.toString() ?? '',
      proficiency: student?.proficiency_level ?? 'unassessed', guardian: contact?.name ?? '', email: contact?.email ?? '', phone: contact?.phone ?? '', batches: student ? existingEnrolments(student.id) : batch ? [batch] : [] });
    sameNameWarned.current = '';
    setDirty(false); setError(''); setNotice(''); setArchiveTarget(null);
  }
  function editBatch(batch?: Batch) {
    setBatchDraft({ id: batch?.id ?? randomUUID(), name: batch?.name ?? '', room: batch?.room ?? '', fee: batch ? (batch.monthly_fee_paise / 100).toFixed(2) : '', instructor: batch?.instructor ?? '', instructorWas: !!batch?.instructor });
    setTiming({ days: [], start: '16:00', minutes: '60' });
    setDirty(!!studentDraft); setError(''); setNotice(''); setArchiveTarget(null);
  }
  function close() {
    if (batchDraft && studentDraft) { setBatchDraft(null); setDirty(true); }
    else { sameNameWarned.current = ''; setStudentDraft(null); setBatchDraft(null); setAddingMembers(false); setSelectedMembers([]); setDirty(false); }
    setDiscard(false); setError('');
  }
  function back() { Keyboard.dismiss(); if (dirty) setDiscard(true); else close(); }
  function updateStudent(field: keyof StudentDraft, value: string | string[]) {
    setStudentDraft(current => current ? { ...current, [field]: value } : current); setDirty(true);
  }
  function updateBatch(field: keyof BatchDraft, value: string) {
    setBatchDraft(current => current ? { ...current, [field]: value } : current); setDirty(true);
  }
  // Close only after the write succeeds. On failure keep the same draft/UUID so
  // Retry is safe. Drafts are in memory; full offline/durable drafts are not built.
  const sameNameWarned = useRef('');
  async function save() {
    if (writeLock.current) return;
    const invalid = batchDraft
      ? validateBatch(batchDraft, data?.batches ?? []) : studentDraft ? validateStudent(studentDraft) : 'Open a record first.';
    if (invalid) { setError(invalid); onViewChange(); return; }
    // #102 (QA-DEF-4001/5704): require E.164 phone with country code in the Students form (keeps OCR scan model flexible).
    if (!batchDraft && studentDraft && studentDraft.phone.trim() && whatsappNumber(studentDraft.phone) === null) {
      setError('Enter the guardian phone with country code (for example +91 98765 43210), or leave it blank.');
      onViewChange(); return;
    }
    // QA-DEF-2005 (rule 3, #39): normalized twin check so duplicate names warn cleanly and reset properly.
    const twinKey = !batchDraft && studentDraft ? studentDraft.name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase() : '';
    if (!batchDraft && studentDraft && !data?.students.some(x => x.id === studentDraft.id)) {
      const twin = data?.students.find(x => !x.archived_at && x.name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase() === twinKey);
      if (twin && sameNameWarned.current !== twinKey) { sameNameWarned.current = twinKey; setError(`Another child is already called ${twin.name}. Press Save student again to add a separate child.`); onViewChange(); return; }
    }
    // FB19 C38: a first-time batch can take its weekly timings. Plan them before anything is saved, so a bad time saves nothing.
    let timingPlan: ClassDraft[] = [];
    if (batchDraft && !data?.batches.some(x => x.id === batchDraft.id) && timing.days.length) {
      const planned = await planFirstClasses(batchDraft);
      if (typeof planned === 'string') { setError(planned); onViewChange(); return; }
      timingPlan = planned;
    }
    writeLock.current = true; setBusy(true); setError(''); setNotice('');
    let saved = false;
    try {
      if (batchDraft) {
        await saveBatch(academy, batchDraft);
        let classNote = '';
        if (timingPlan.length) {
          const made = await createRepeats(academy, timingPlan.map(draft => ({ date: draft.startDate, startTime: draft.startTime, endTime: draft.endTime, draft })), timezone, saveClass);
          classNote = made.failed ? ` ${made.created} of ${timingPlan.length} classes were created; ${made.failed} could not be saved (${made.firstError}). Open the batch and use Repeat a class weekly to add the rest.` : ` ${made.created} ${made.created === 1 ? 'class' : 'classes'} added to the schedule.`;
        }
        if (studentDraft) {
          setStudentDraft(value => value ? { ...value, batches: [...new Set([...value.batches, batchDraft.id])] } : value);
          setBatchDraft(null); setDirty(true);
          setNotice(`Batch created and selected. Save the student to finish.${classNote}`);
        } else { close(); if (openedDirectly.current) { setActiveBatch(batchDraft.id); setTab('batches'); openedDirectly.current = false; } setNotice(`Batch saved.${classNote}`); }
      } else if (studentDraft) { await saveStudent(academy, studentDraft); const wasSeparate = sameNameWarned.current === twinKey && twinKey !== ''; close(); setNotice(wasSeparate ? 'Student saved as a separate child.' : 'Student saved.'); sameNameWarned.current = ''; }
      saved = true;
    } catch (failure) { setError(rosterFailure(failure, 'The save could not be confirmed. Your entries are still here. Retry safely.')); onViewChange(); }
    finally { writeLock.current = false; setBusy(false); }
    // QA-DEF-4101: the save is confirmed, so the busy flag is already released; the list refresh has its own loading state.
    if (saved) await reload();
  }
  // Plans the first weekly classes from the form (8 weeks from today, holidays skipped). Returns the drafts, or the problem text.
  async function planFirstClasses(draft: BatchDraft): Promise<ClassDraft[] | string> {
    const minutes = Number(timing.minutes.trim());
    const [h, m] = timing.start.trim().split(':').map(Number);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timing.start.trim()) || !Number.isInteger(minutes) || minutes < 15 || minutes > 480) return 'Enter the class start as HH:MM (for example 16:00) and the length in minutes (15 to 480).';
    const endMin = h * 60 + m + minutes; if (endMin >= 1440) return 'The class must end before midnight. Use an earlier start or a shorter length.';
    const endTime = `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`;
    let holidays: string[] = []; try { holidays = supabase ? await loadHolidayDates(supabase as never, academy) : []; } catch { holidays = []; }
    const from = today, until = new Date(Date.parse(`${from}T12:00:00Z`) + 7 * (DEFAULT_WEEKS - 1) * 86_400_000).toISOString().slice(0, 10);
    const plan = planWeekdays({ batch: draft.id, days: timing.days, from, until, startTime: timing.start.trim(), endTime, room: draft.room }, { timezone, existing: [], holidayDates: holidays, newId: randomUUID });
    if (!plan.ok) return plan.reason;
    return plan.items.map(i => i.draft);
  }
  async function saveBeforePhoto() {
    if (!studentDraft || writeLock.current) throw new Error('Student unavailable');
    const invalid=validateStudent(studentDraft);if(invalid){setError(invalid);throw new Error('Complete the student fields first');}
    writeLock.current=true;
    try {await saveStudent(academy,studentDraft);await reload();setDirty(false);setNotice('Student details saved.');}
    finally {writeLock.current=false;}
  }
  // QA-DEF-4101 follow-up (#400 pattern): hold busy/writeLock only for the write itself. Once the write is confirmed the lock is
  // released in finally, the confirmation is shown, and only then is the list refreshed (it has its own loading state).
  // The write is sent once; a failure is shown and never retried automatically.
  async function lockedWrite(write: () => Promise<() => void>, fail: (failure: unknown) => void) {
    if (busy || writeLock.current || settlingRef.current) return;
    writeLock.current = true; setBusy(true); setError(''); setNotice('');
    let confirmed: (() => void) | null = null;
    try { confirmed = await write(); }
    catch (failure) { fail(failure); }
    finally { writeLock.current = false; setBusy(false); }
    if (!confirmed) return;
    settlingRef.current = true; setSettling(true);
    const refreshing = reload();
    confirmed();
    try { await refreshing; } finally { settlingRef.current = false; setSettling(false); }
  }
  async function confirmArchive() {
    const target = archiveTarget; if (!target) return;
    await lockedWrite(async () => { await archiveStudent(target.id); setArchiveTarget(null); return () => setNotice('Student archived. Their history has been retained.'); },
      failure => { setArchiveTarget(null); setError(rosterFailure(failure, 'Archiving could not be confirmed. Retry safely.')); });
  }

  // P5-3: restoring only lifts the archive. History, enrolments and active parent connections were never removed.
  async function confirmRestoreStudent(student: Student) {
    await lockedWrite(async () => { const linked = await restoreStudent(student.id); return () => setNotice(restoreStudentNotice(student.name, linked)); },
      failure => setError(rosterFailure(failure, 'Restoring could not be confirmed. Reload the list, then retry.')));
  }
  async function confirmArchiveBatch() {
    const target = archiveBatchTarget; if (!target) return;
    await lockedWrite(async () => { await archiveBatch(target.id); setArchiveBatchTarget(null); return () => setNotice(`${target.name} archived. Its students, classes and history are kept; restore it any time.`); },
      failure => { setArchiveBatchTarget(null); setError(archiveBatchFailure(failure) ?? rosterFailure(failure, 'Archiving the batch could not be confirmed. Retry safely.')); });
  }
  async function confirmRestoreBatch(batch: Batch) {
    await lockedWrite(async () => { await restoreBatch(batch.id); return () => setNotice(`${batch.name} is active again.`); },
      failure => setError(restoreBatchFailure(failure) ?? rosterFailure(failure, 'Restoring the batch could not be confirmed. Reload the list, then retry.')));
  }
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
  async function saveMembers() {
    if (!activeBatch || !selectedMembers.length || writeLock.current) return;
    writeLock.current = true; setBusy(true); setError('');
    try { await addBatchStudents(academy, activeBatch, selectedMembers); setSelectedMembers([]); setAddingMembers(false); setDirty(false); await reload(); setNotice('Students added to this batch.'); }
    catch (failure) { setError(rosterFailure(failure, 'Adding students could not be confirmed. Your selection is retained; retry safely.')); }
    finally { writeLock.current = false; setBusy(false); }
  }
  const profile = data?.students.find(student=>student.id===profileId);
  const profileBatches = profile ? data?.enrolments.filter(e=>e.student_id===profile.id&&e.starts_on<=today&&(!e.ends_on||e.ends_on>=today)).map(e=>data.batches.find(b=>b.id===e.batch_id)).filter((b):b is Batch=>!!b)??[] : [];
  const profileContact = data?.contacts.find(contact=>contact.student_id===profile?.id);
  const profileEnrolments = profile ? (data?.enrolments.filter(e=>e.student_id===profile.id&&e.starts_on<=today&&(!e.ends_on||e.ends_on>=today)).flatMap(e=>{const batch=data.batches.find(b=>b.id===e.batch_id);return batch?[{enrolment:e,batch}]:[];})??[]) : [];
  const leftBefore = (batch: Batch) => !!profile && !!data?.enrolments.some(e=>e.student_id===profile.id&&e.batch_id===batch.id);
  const transferTargets = profile ? batches.filter(batch=>!leftBefore(batch)) : [];
  const transferSkipped = profile ? batches.filter(batch=>leftBefore(batch)&&!profileEnrolments.some(x=>x.batch.id===batch.id)) : [];
  const [childStages,setChildStages]=useState<string[]>([]);
  const stageKey=profileBatches.map(b=>b.id).join(',');
  useEffect(()=>{let on=true;setChildStages([]);if(profile&&stageKey)void Promise.all(stageKey.split(',').map(b=>loadPath(deviceStorage as KV,academy,b).catch(()=>null))).then(ps=>{if(on)setChildStages(stagesForChild(ps.filter((p):p is TeachingPath=>!!p)));});return()=>{on=false;};},[academy,profile?.id,stageKey]);
  const selectedBatch = data?.batches.find(batch => batch.id === activeBatch && !batch.archived_at);
  const members = data && activeBatch ? batchStudents(data, activeBatch, today) : [];
  function setupItems(b: Batch): BatchSetupItem[] {
    const items: BatchSetupItem[] = [];
    if (!members.length) items.push({ key: 'students', text: 'Add students', onPress: () => { setAddingMembers(true); setSelectedMembers([]); setMemberSearch(''); } });
    if (!(b.monthly_fee_paise > 0)) items.push({ key: 'fees', text: 'Add fees', onPress: () => editBatch(b) });
    if (!(b.room ?? '').trim()) items.push({ key: 'location', text: 'Add location', onPress: () => editBatch(b) });
    if (hasClasses === false) items.push({ key: 'schedule', text: 'Add schedule', onPress: onScheduleBatch ? () => onScheduleBatch(b.id) : undefined });
    return items;
  }
  // FB19 C29: whether the open batch has any class in the schedule window. Unknown (read failed) never counts as missing.
  const selectedBatchId = selectedBatch?.id;
  useEffect(() => { let on = true; setHasClasses(null); if (selectedBatchId) void loadScheduleOverview(academy, new Date().toISOString()).then(rows => { if (on) setHasClasses(rows.some(r => r.batch_id === selectedBatchId)); }).catch(() => { if (on) setHasClasses(null); }); return () => { on = false; }; }, [academy, selectedBatchId, data]);
  const heading = batchDraft ? (studentDraft ? 'Create a batch for this student' : data?.batches.some(x => x.id === batchDraft.id) ? 'Edit batch' : 'Create a batch') : studentDraft ? (data?.students.some(x => x.id === studentDraft.id) ? 'Edit student' : 'Add a student')
    : profile ? profile.name : selectedBatch ? (batchPage === 'makeup' ? 'Make-up classes' : selectedBatch.name) : tab === 'students' ? 'Students' : 'Your batches';
  const list = data?.students.filter(student => (!!student.archived_at === showArchived) && student.name.toLowerCase().includes(search.toLowerCase())
    && (batchFilter === 'all' || data.enrolments.some(e => e.student_id === student.id && e.batch_id === batchFilter))) ?? [];
  async function refreshImported(result:SavedRosterImport){
    const fresh=await reload();setStudentDraft(null);setDirty(false);setSearch('');setBatchFilter('all');setShowArchived(false);
    return !!fresh&&result.ids.every(id=>fresh.students.some(student=>student.id===id))&&(!result.batchId||result.ids.every(id=>fresh.enrolments.some(enrolment=>enrolment.student_id===id&&enrolment.batch_id===result.batchId)));
  }
  if(scanOpen&&data)return <ScanRosterScreen academy={academy} roster={data} initialBatch={tab==='batches'?activeBatch:null} onDirtyChange={setDirty} onBusyChange={setPhotoBusy} onViewChange={onViewChange}
    onCancel={()=>{setScanOpen(false);setDirty(false);void reload();onViewChange();}}
    onSaved={refreshImported}
    onOpenBatch={id=>{setScanOpen(false);setProfileId(null);setStudentDraft(null);setTab('batches');setActiveBatch(id);setAddingMembers(false);setDirty(false);onViewChange();}}
    onOpenStudent={id=>{setScanOpen(false);setStudentDraft(null);setTab('students');setProfileId(id);setProfileAddBatch(false);setDirty(false);onViewChange();}}/>;
  return <View style={s.root} pointerEvents={photoBusy ? 'none' : 'auto'}>
    <Text style={s.kicker}>THE PEOPLE BEHIND YOUR TEACHING</Text><Text accessibilityRole="header" style={s.heading}>{heading}</Text>
    {tab==='students'&&!profile&&!selectedBatch&&!studentDraft&&!batchDraft&&!!data&&<Text style={s.body}>{(n=>`${n} ${n===1?'child':'children'}`)(data.students.filter(x=>!x.archived_at).length)} · {(n=>`${n} ${n===1?'batch':'batches'}`)(data.batches.filter(x=>!x.archived_at).length)}</Text>}
    {/* Inline context stays available; ActionFeedback announces the result outside scrolling. */}
    {!!notice && <Text style={s.notice}>{notice}</Text>}
    {!!error && <Text style={s.error}>{error}</Text>}
    <ConfirmDialog visible={discard} title="Discard your unsaved changes?" message="Keep editing to retain this form, or discard it to go back."
      confirmLabel="Discard changes" cancelLabel="Keep editing" onConfirm={close} onCancel={() => setDiscard(false)} />
    {studentDraft && !batchDraft ? <View style={s.card}>
      {!data?.students.some(x=>x.id===studentDraft.id)&&<Button label="Scan a student list instead" soft disabled={working||dirty} onPress={()=>{setScanOpen(true);onViewChange();}}/>}
      <Text style={s.formSectionTitle}>Student details</Text>
      <Text style={s.body}>Keep the student’s age and learning level easy to find.</Text>
      <Field label="Student name" value={studentDraft.name} onChange={value => updateStudent('name', value)} disabled={locked} />
      <Field label="Age (optional)" kind="number" value={studentDraft.age} onChange={value => updateStudent('age', value)} disabled={locked} />
      <Text style={s.label}>Proficiency level</Text>
      <View style={s.levelChoices}>{(Object.keys(proficiencyLabels) as Proficiency[]).map(level=><Pressable key={level} accessibilityRole="radio" accessibilityLabel={`Proficiency ${proficiencyLabels[level]}`} accessibilityState={{selected:(studentDraft.proficiency??'unassessed')===level,disabled:locked}} disabled={locked} onPress={()=>updateStudent('proficiency',level)} style={[s.levelChoice,(studentDraft.proficiency??'unassessed')===level&&s.selected]}><Text style={[s.label,(studentDraft.proficiency??'unassessed')===level&&s.selectedText]}>{proficiencyLabels[level]}</Text></Pressable>)}</View>
      <Text style={s.formSectionTitle}>Guardian contact</Text><Text style={s.body}>Optional contact details. This does not create a parent account or send an invitation.</Text>
      <Field label="Guardian name" value={studentDraft.guardian} onChange={value => updateStudent('guardian', value)} disabled={locked} />
      <Field label="Guardian email" kind="email" max={320} value={studentDraft.email} onChange={value => updateStudent('email', value)} disabled={locked} />
      <Field label="Guardian phone" kind="phone" max={30} value={studentDraft.phone} onChange={value => updateStudent('phone', value)} disabled={locked} />
      <Text style={s.formSectionTitle}>Batches</Text><Text style={s.body}>Choose one or more batches for this student. Existing enrolments are retained; moving or ending an enrolment comes in a later module.</Text>
      <Button label="Create a new batch" soft disabled={locked} onPress={() => editBatch()} />
      {!batches.length && <Text style={s.body}>Create a batch first, or save this student without a batch.</Text>}
      {batches.map(batch => {
        const enrolled = existingEnrolments(studentDraft.id).includes(batch.id);
        const selected = studentDraft.batches.includes(batch.id);
        return <Pressable key={batch.id} accessibilityRole="checkbox" accessibilityLabel={batch.name} aria-checked={selected} accessibilityState={{ checked: selected, disabled: busy || enrolled }} disabled={busy || enrolled}
          onPress={() => updateStudent('batches', selected ? studentDraft.batches.filter(id => id !== batch.id) : [...studentDraft.batches, batch.id])} style={[s.check, selected && s.selected]}>
          <Text style={[s.label,selected&&s.selectedText]}>{selected ? '[✓]' : '[ ]'} {batch.name}</Text>{enrolled && <Text style={[s.caption,selected&&s.selectedText]}>Already enrolled</Text>}
        </Pressable>;
      })}
      <PhotoControl key={studentDraft.id} academy={academy} kind="student" id={studentDraft.id} exists={!!data?.students.some(student=>student.id===studentDraft.id)} disabled={busy} beforeUpload={saveBeforePhoto} onWorking={setPhotoBusy} />
      <Button label={busy ? 'Saving…' : 'Save student'} disabled={locked} onPress={() => { void save(); }} />
      <Button label={profileId?"Back to profile":"Back to students"} soft disabled={locked} onPress={back} />
    </View> : batchDraft ? <View style={s.card}>
      {data?.batches.some(x => x.id === batchDraft.id) ? null : templatePicker?.({ disabled: locked, onPick: t => { setBatchDraft(d => d ? { ...d, name: d.name.trim() ? d.name : t.name.slice(0, 80), room: t.room } : d); setDirty(true); } })}
      <Field label="Batch name" value={batchDraft.name} disabled={locked} onChange={value => updateBatch('name', value)} />
      <Field label="Room or location" value={batchDraft.room} disabled={locked} onChange={value => updateBatch('room', value)} />
      <Field label="Instructor (optional)" value={batchDraft.instructor ?? ''} disabled={locked} onChange={value => updateBatch('instructor', value)} />
      <Text style={s.body}>Only a batch name is required. Fees can be set later.</Text>
      <Field label="Monthly fee (₹)" kind="money" max={12} value={batchDraft.fee} disabled={locked} onChange={value => updateBatch('fee', value)} />
      <Text style={s.body}>This sets a default fee. It does not issue an invoice or collect money.</Text>
      {!data?.batches.some(x => x.id === batchDraft.id) && <View style={s.field}>
        <Text style={s.label}>Class days and time (optional)</Text>
        <Text style={s.body}>Pick the weekly days to add the next 8 weeks of classes now. Holidays are skipped. You can also do this later.</Text>
        <View style={s.chips}>{([[1, 'Mon', 'Monday'], [2, 'Tue', 'Tuesday'], [3, 'Wed', 'Wednesday'], [4, 'Thu', 'Thursday'], [5, 'Fri', 'Friday'], [6, 'Sat', 'Saturday'], [0, 'Sun', 'Sunday']] as [number, string, string][]).map(([v, short, long]) => { const on = timing.days.includes(v); return <Pressable key={v} accessibilityRole="button" accessibilityLabel={long} aria-pressed={on} accessibilityState={{ selected: on, disabled: locked }} disabled={locked} onPress={() => { setTiming(x => ({ ...x, days: on ? x.days.filter(d => d !== v) : [...x.days, v] })); setDirty(true); }} style={[s.chip, on && s.selected]}><Text style={[s.label, on && s.selectedText]}>{short}</Text></Pressable>; })}</View>
        {timing.days.length > 0 && <>
          <Field label="Class start time" value={timing.start} disabled={locked} max={5} onChange={v => { setTiming(x => ({ ...x, start: v })); setDirty(true); }} />
          <Field label="Class length (minutes)" kind="number" max={3} value={timing.minutes} disabled={locked} onChange={v => { setTiming(x => ({ ...x, minutes: v })); setDirty(true); }} />
        </>}
      </View>}
      <Button label={busy ? 'Saving…' : 'Save batch'} disabled={locked} onPress={() => { void save(); }} />
      <Button label="Back to batches" soft disabled={locked} onPress={back} />
    </View> : profile ? <>
      <Text style={s.body}>{profile.age_years===null?'Age not provided':`Age ${profile.age_years}`} · {proficiencyLabels[profile.proficiency_level??'unassessed']} · record {profile.id.slice(0,8)}</Text>
      {!!profile.archived_at&&<Text style={s.body}>Archived. Parent access is off and history is kept.</Text>}
      <SafetyBanner key={`banner-${profile.id}`} studentId={profile.id} />
      <View style={s.card}>
        <Text accessibilityRole="header" style={s.title}>Enrolments</Text>
        {!profileEnrolments.length&&<Text style={s.body}>This student is not in a batch yet.</Text>}
        {profileEnrolments.map(({enrolment,batch})=><View key={batch.id} style={s.enrolment}>
          <View style={s.studentHeading}><Text style={[s.title,s.grow]}>{batch.name}</Text>{(()=>{const p=currentPause(data?.pauses,enrolment.id,today);return p&&p.paused_from<=today&&!batch.archived_at?<Chip label="Paused" tone="warn" />:<Chip label={batch.archived_at?'Archived':'Active'} tone={batch.archived_at?'neutral':'good'} />;})()}</View>
          <Text style={s.body}>{enrolmentDates(enrolment,today)}{batch.archived_at?' · read only':''}</Text>
          {(()=>{const p=currentPause(data?.pauses,enrolment.id,today);return p?<Text accessibilityLabel={pauseLabel(p,today)} style={s.body}>{pauseDetail(p)} Not on the attendance list; no new fee invoice for a fully paused month.</Text>:null;})()}
          <Button label={`See your batch ${batch.name}`} soft disabled={working||!!batch.archived_at} onPress={()=>{setProfileId(null);setProfileAddBatch(false);setTab('batches');setActiveBatch(batch.id);onViewChange();}}/>
          {!profile.archived_at&&!batch.archived_at&&(leaving?.batch.id===batch.id?<View style={s.card}>
            <Field label={`Last class date in ${batch.name} (YYYY-MM-DD)`} value={leaving.date} disabled={locked} max={10} onChange={value=>setLeaving({batch,date:value})}/>
            <Text style={s.caption}>{profile.name} stays in all other batches. Attendance already recorded is kept. A future date can be undone.</Text>
            <Button label={`Confirm leaving ${batch.name}`} disabled={locked} onPress={()=>{void confirmLeave(profile);}}/>
            <Button label={`Keep in ${batch.name}`} soft disabled={locked} onPress={()=>{setLeaving(null);setError('');}}/>
          </View>:transferring?.id===batch.id?<View style={s.card}>
            <Text style={s.title}>Transfer {profile.name} out of {batch.name}</Text>
            <Text style={s.caption}>Joins the new batch today. The last class in {batch.name} is today. Attendance already recorded is kept.</Text>
            {transferTargets.length?transferTargets.map(target=><Button key={target.id} label={`Transfer to ${target.name}`} soft disabled={locked} onPress={()=>{void confirmTransfer(profile,batch,target);}}/>):<Text style={s.body}>No other batch to move to. Create a batch first.</Text>}
            {!!transferSkipped.length&&<Text style={s.caption}>Not offered because {profile.name} already left them: {transferSkipped.map(b=>b.name).join(', ')}.</Text>}
            <Button label="Cancel transfer" soft disabled={locked} onPress={()=>setTransferring(null)}/>
          </View>:pausing?.batch.id===batch.id?<View style={s.card}>
            <Text style={s.title}>Pause {profile.name} in {batch.name}</Text>
            <Field label={`First paused day in ${batch.name} (YYYY-MM-DD, blank = today)`} value={pausing.from} disabled={locked} max={10} onChange={value=>setPausing({batch,from:value,until:pausing.until})}/>
            <Field label={`Last paused day in ${batch.name} (YYYY-MM-DD, blank = until I resume)`} value={pausing.until} disabled={locked} max={10} onChange={value=>setPausing({batch,from:pausing.from,until:value})}/>
            <Text style={s.caption}>{profile.name} stays enrolled. Paused days are left off the attendance list, and a month paused on every day gets no new invoice. Resume any time.</Text>
            <Button label={`Confirm pause in ${batch.name}`} disabled={locked} onPress={()=>{void confirmPause(profile);}}/>
            <Button label={`Keep ${profile.name} active in ${batch.name}`} soft disabled={locked} onPress={()=>{setPausing(null);setError('');}}/>
          </View>:<View style={s.tabs}>
            {currentPause(data?.pauses,enrolment.id,today)
              ?<Pressable accessibilityRole="button" accessibilityLabel={`Resume ${batch.name}`} accessibilityState={{disabled:locked}} disabled={locked} onPress={()=>{void confirmResume(profile,batch);}} style={[s.button,s.soft]}><Text style={[s.buttonText,s.softText]}>Resume</Text></Pressable>
              :<Pressable accessibilityRole="button" accessibilityLabel={`Pause ${batch.name}`} accessibilityState={{disabled:locked}} disabled={locked} onPress={()=>{setPausing({batch,from:'',until:''});setLeaving(null);setTransferring(null);setError('');setNotice('');}} style={[s.button,s.soft]}><Text style={[s.buttonText,s.softText]}>Pause</Text></Pressable>}
            {enrolment.ends_on&&enrolment.ends_on>=today
              ?<Pressable accessibilityRole="button" accessibilityLabel={`Undo leaving ${batch.name}`} accessibilityState={{disabled:locked}} disabled={locked} onPress={()=>{setPausing(null);setLeaving(null);setTransferring(null);void undoLeave(profile,batch);}} style={[s.button,s.soft]}><Text style={[s.buttonText,s.softText]}>Undo leaving</Text></Pressable>
              :<Pressable accessibilityRole="button" accessibilityLabel={`Leave ${batch.name}`} accessibilityState={{disabled:locked}} disabled={locked} onPress={()=>{setPausing(null);setLeaving({batch,date:''});setTransferring(null);setError('');setNotice('');}} style={[s.button,s.soft]}><Text style={[s.buttonText,s.softText]}>Leave this batch</Text></Pressable>}
            <Pressable accessibilityRole="button" accessibilityLabel={`Transfer ${batch.name}`} accessibilityState={{disabled:locked}} disabled={locked} onPress={()=>{setPausing(null);setTransferring(batch);setLeaving(null);setError('');setNotice('');}} style={[s.button,s.soft]}><Text style={[s.buttonText,s.softText]}>Transfer</Text></Pressable>
          </View>)}
        </View>)}
      </View>
      <View style={s.tabs}>
        <Button label="Edit student details" soft disabled={working||!!profile.archived_at} onPress={()=>editStudent(profile)} />
        {!profile.archived_at&&<Button label={profileAddBatch?'Close batch choices':'Add batch to this student'} soft disabled={locked} onPress={()=>setProfileAddBatch(value=>!value)} />}
      </View>
      {profileAddBatch&&!profile.archived_at&&<View style={s.card}>
        <Text style={s.body}>Choose an existing batch. The student keeps their other batches.</Text>
        {batches.filter(batch=>!data?.enrolments.some(e=>e.student_id===profile.id&&e.batch_id===batch.id)).map(batch=><Button key={batch.id} label={`Join ${batch.name}`} soft disabled={locked} onPress={()=>{if(writeLock.current)return;writeLock.current=true;setBusy(true);void addBatchStudents(academy,batch.id,[profile.id]).then(async()=>{await reload();setProfileAddBatch(false);setNotice('Student added to the batch.');}).catch(failure=>setError(rosterFailure(failure,'Adding this batch could not be confirmed. Retry safely.'))).finally(()=>{writeLock.current=false;setBusy(false);});}} />)}
        <Button label="Create a batch for this student" soft disabled={locked} onPress={()=>{editStudent(profile);editBatch();setDirty(true);}} />
      </View>}
      {!profile.archived_at&&<ParentConnectionCard key={`conn-${profile.id}`} academy={academy} studentId={profile.id} guardian={profileContact?.name??null} reloadKey={connectionKey} />}
      {!profile.archived_at && <ParentLinkCard key={`link-${profile.id}`} academy={academy} student={profile.id} name={profile.name} savedEmail={profileContact?.email} coachName={coachName} academyName={academyName} disabled={locked} onWorking={value=>{setBusy(value);if(!value)setConnectionKey(k=>k+1);}} />}
      <ConsentCard key={`consent-${profile.id}`} academy={academy} studentId={profile.id} readOnly={!!profile.archived_at} guardianFallback={profileContact?.name??''} />
      <View style={s.card}>
        <Text style={s.title}>Guardian</Text>
        <Text style={s.body}>{profileContact?.name??'No guardian details yet'}</Text>
        {!!profileContact?.phone&&<Text style={s.body}>{profileContact.phone}</Text>}
        {!!profileContact?.email&&<Text style={s.body}>{profileContact.email}</Text>}
      </View>
      {!profile.archived_at && <ChildExtras key={`extras-${profile.id}`} academy={academy} student={profile.id} name={profile.name} batchNames={(data?.enrolments ?? []).filter(e => e.student_id === profile.id).map(e => data?.batches.find(b => b.id === e.batch_id)?.name ?? '')} kv={deviceStorage as KV} />}
      <SafetyNote key={`note-${profile.id}`} studentId={profile.id} readOnly={!!profile.archived_at} onSaved={() => setFlagRefresh(n => n + 1)} />
      <SafetyCardForm key={`card-${profile.id}`} studentId={profile.id} readOnly={!!profile.archived_at} />
      <View style={s.card}>
        <PhotoControl key={profile.id} academy={academy} kind="student" id={profile.id} exists disabled={busy} locked={!!profile.archived_at} onWorking={setPhotoBusy}/>
      </View>
      {!profile.archived_at && <CoachThread key={`thread-${profile.id}`} academy={academy} student={profile.id} name={profile.name} timezone={timezone ?? 'Asia/Kolkata'} />}
      {!profile.archived_at && <CheckInCard key={`checkin-${profile.id}`} academy={academy} academyName={academyName ?? 'Your academy'} timezone={timezone ?? 'Asia/Kolkata'} student={profile.id} name={profile.name} />}
      {!profile.archived_at && <MonthlyReportCard key={`report-${profile.id}`} academy={academy} academyName={academyName ?? 'Your academy'} timezone={timezone ?? 'Asia/Kolkata'} student={profile.id} name={profile.name} phone={firstWhatsappPhone((data?.contacts??[]).filter(contact=>contact.student_id===profile.id).map(contact=>contact.phone))} stages={childStages} disabled={locked} />}
      {profile.archived_at?<Button label={`Restore ${profile.name}`} soft disabled={locked} onPress={()=>{void confirmRestoreStudent(profile);}} />:<Button label={`Archive ${profile.name}`} soft disabled={locked} onPress={()=>setArchiveTarget(profile)} />}
      <ConfirmDialog visible={archiveTarget !== null} title={`Archive ${archiveTarget?.name ?? 'student'}?`} message="The student leaves the active list. Their attendance, observations, and fee records are retained." confirmLabel="Confirm archive" cancelLabel="Cancel archive" busy={busy || settling} onConfirm={() => { void confirmArchive(); }} onCancel={() => setArchiveTarget(null)} />
      <Button label={activeBatch?'Back to batch roster':'Back to students'} soft disabled={locked} onPress={()=>{setProfileId(null);setProfileAddBatch(false);onViewChange();}} />
    </> : <>
      {tab==='batches'&&<View style={s.tabs}><Button label="Students" soft disabled={locked} onPress={() => { setTab('students'); setError(''); }} />
        <Button label="Batches" disabled={locked} onPress={() => { setTab('batches'); setError(''); }} /></View>}
      {loading && <ActivityIndicator accessibilityLabel="Loading roster" color={c.sky} />}
      {tab==='batches'&&!!error&&<Button label="Refresh roster" soft disabled={loading || busy} onPress={() => { setNotice(''); void reload().then(ok => { if (ok) setNotice('Roster refreshed.', { title: 'Refresh complete' }); }); }} />}
      {tab === 'students' ? <>
        {!!data && !error && <SafetyFlagsNotice state={safety} />}
        {data && <>
          <Field label="Search students" value={search} disabled={locked} onChange={v => { setSearch(v); setVisibleCount(50); }} />
          <Button label="Search" soft disabled={locked} onPress={() => Keyboard.dismiss()} />
          <View style={s.chips}>{[{ id: 'all', name: 'All batches' }, ...batches].map(b => { const on = !showArchived && batchFilter === b.id; return <Pressable key={b.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setBatchFilter(b.id); setShowArchived(false); setVisibleCount(50); }} style={[s.chip, on && s.selected]}><Text style={[s.label,on&&s.selectedText]}>{b.name}</Text></Pressable>; })}
            <Pressable accessibilityRole="button" accessibilityState={{ selected: showArchived }} onPress={() => { setShowArchived(true); setBatchFilter('all'); setVisibleCount(50); }} style={[s.chip, showArchived && s.selected]}><Text style={[s.label,showArchived&&s.selectedText]}>Archived</Text></Pressable></View>
          {!list.length && <Text style={s.body}>{search || batchFilter !== 'all' ? 'No students match these filters.' : showArchived ? 'No archived students.' : (ownerTools ? 'No students yet. Add your first student.' : 'No students in your batches yet. The academy owner adds students.')}</Text>}
          {list.slice(0, visibleCount).map(student => <Pressable key={student.id} accessibilityRole="button" accessibilityLabel={`View profile for ${student.name}`} onPress={()=>{setProfileId(student.id);setProfileAddBatch(false);onViewChange();}} style={[s.card,s.studentRow]}>
            {photoUrls[student.id]?<Image accessibilityLabel={`Photo of ${student.name}`} source={{uri:photoUrls[student.id]}} style={s.smallAvatar}/>:<View style={s.initialAvatar}><Text style={s.initial}>{student.name.slice(0,1).toUpperCase()}</Text></View>}
            <View style={s.rowText}>
              <View style={s.studentHeading}><Text style={s.title}>{student.name}</Text><SafetyBadge state={safety} studentId={student.id} /></View>
              {student.archived_at ? <Text style={s.body}>Archived</Text> : <Text style={s.body}>{attendanceLine(signals[student.id], timezone)}</Text>}
              <Text style={s.body}>{data.enrolments.filter(e => e.student_id === student.id && e.starts_on <= today && (!e.ends_on || e.ends_on >= today)).map(e => data.batches.find(b => b.id === e.batch_id)?.name).filter(Boolean).join(' · ') || 'No batches yet'}</Text>
            </View>
            {!student.archived_at && signals[student.id]?.overdue && <Text accessibilityLabel="Fee overdue" style={s.overdueChip}>Fee overdue</Text>}
            <PrototypeIcon name="chev" size={18} color={c.muted} />
          </Pressable>)}
          {list.length > visibleCount && <Button label={`Show more students (${list.length - visibleCount} remaining)`} soft disabled={loading || busy} onPress={() => setVisibleCount(n => n + 50)} />}
        </>}
        {ownerTools && <Button label="Add a student" disabled={!data || loading || working} onPress={() => editStudent()} />}
        {ownerTools && <Button label="Scan student list" soft disabled={!data||loading||working} onPress={()=>{setScanOpen(true);onViewChange();}}/>}
        <View style={s.tabs}><Button label="Refresh roster" soft disabled={loading || busy} onPress={() => { setNotice(''); void reload().then(ok => { if (ok) setNotice('Roster refreshed.', { title: 'Refresh complete' }); }); }} />
          <Button label="Batches" soft disabled={locked} onPress={() => { setTab('batches'); setError(''); }} /></View>
      </> : selectedBatch && batchPage === 'makeup' ? <>
        <MakeupCard key={`makeup-${selectedBatch.id}`} academy={academy} academyName={academyName ?? 'Your academy'} batch={selectedBatch.id} batchName={selectedBatch.name} timezone={timezone} members={members.map(m => { const en = (data?.enrolments ?? []).find(e => e.student_id === m.id && e.batch_id === selectedBatch.id); return { id: m.id, name: m.name, starts_on: en?.starts_on ?? null, ends_on: en?.ends_on ?? null, phone: firstWhatsappPhone((data?.contacts ?? []).filter(k => k.student_id === m.id).map(k => k.phone)) }; })} />
        <MakeupProposeCard key={`makeup-propose-${selectedBatch.id}`} academy={academy} batch={selectedBatch.id} timezone={timezone} members={members.map(m => ({ id: m.id, name: m.name, phone: null }))} />
        <Button label="Back to batch" soft disabled={locked} onPress={() => { setBatchPage(null); onViewChange(); }} />
      </> : selectedBatch ? <>
        <BatchDetail name={selectedBatch.name} room={selectedBatch.room ?? ''} instructor={selectedBatch.instructor ?? ''}
          feeText={ownerTools ? `${formatFee(selectedBatch.monthly_fee_paise)} per student / month` : null} loading={loading && !data} locked={locked}
          students={members.map(m => ({ id: m.id, name: m.name }))} suggestion={batchSuggestion?.({ id: selectedBatch.id, name: selectedBatch.name }) ?? null}
          onSchedule={onScheduleBatch ? () => onScheduleBatch(selectedBatch.id) : undefined}
          onUseSuggestion={batchSuggestion && onScheduleBatch ? () => onScheduleBatch(selectedBatch.id) : undefined} useLabel="Plan class"
          studentsSlot={<>
        {addingMembers ? <View style={s.card}>
          <Text style={s.title}>Add existing students</Text>
          <Field label="Find an existing student" value={memberSearch} disabled={locked} onChange={setMemberSearch} />
          {data?.students.filter(student => !student.archived_at && student.name.toLowerCase().includes(memberSearch.toLowerCase())
            && !data.enrolments.some(e => e.student_id === student.id && e.batch_id === activeBatch)).map(student => <Pressable key={student.id}
              accessibilityRole="checkbox" accessibilityLabel={`Add ${student.name} to batch`} aria-checked={selectedMembers.includes(student.id)}
              accessibilityState={{ checked: selectedMembers.includes(student.id), disabled: busy }} disabled={locked}
              onPress={() => { setSelectedMembers(ids => ids.includes(student.id) ? ids.filter(id => id !== student.id) : [...ids, student.id]); setDirty(true); }} style={[s.check, selectedMembers.includes(student.id) && s.selected]}>
              <Text style={[s.label,selectedMembers.includes(student.id)&&s.selectedText]}>{selectedMembers.includes(student.id) ? '✓ ' : '+ '}{student.name}</Text>
            </Pressable>)}
          <Text style={s.caption}>Students already in this batch are retained. The same student can belong to other batches too.</Text>
          <Button label={`Add selected students (${selectedMembers.length})`} disabled={busy || !selectedMembers.length} onPress={() => { void saveMembers(); }} />
          <Button label="Cancel adding students" soft disabled={locked} onPress={back} />
        </View> : <>
          {ownerTools && <>
          <Button label="Scan student list into this batch" soft disabled={working||loading} onPress={()=>{setScanOpen(true);onViewChange();}}/>
          <Button label="Add new student to this batch" soft disabled={working || loading} onPress={() => editStudent(undefined, selectedBatch.id)} />
          </>}
          {!error && <SafetyFlagsNotice state={safety} />}
          {members.map(student => <View key={student.id} style={s.card}>
            <Pressable accessibilityRole="button" accessibilityLabel={`View profile for ${student.name}`} onPress={()=>{setProfileId(student.id);setProfileAddBatch(false);onViewChange();}} style={s.studentHeading}>{photoUrls[student.id]?<Image accessibilityLabel={`Photo of ${student.name}`} source={{uri:photoUrls[student.id]}} style={s.smallAvatar}/>:<View style={s.initialAvatar}><Text style={s.initial}>{student.name.slice(0,1).toUpperCase()}</Text></View>}<Text style={s.title}>{student.name}</Text></Pressable>
            <SafetyBadge state={safety} studentId={student.id} />
            <Text style={s.body}>{data?.contacts.find(c => c.student_id === student.id)?.name ? `Guardian: ${data.contacts.find(c => c.student_id === student.id)!.name}` : 'Guardian not provided'}</Text>
            <Button label={`Edit ${student.name}`} soft disabled={locked} onPress={() => editStudent(student)} />
          </View>)}
        </>}
          </>}
          setup={ownerTools ? { missing: setupItems(selectedBatch), onSetItUp: () => editBatch(selectedBatch) } : undefined}
          onEdit={ownerTools ? () => editBatch(selectedBatch) : undefined} onAddStudents={ownerTools ? () => { setAddingMembers(true); setSelectedMembers([]); setMemberSearch(''); } : undefined} />
        <RepeatClassesCard key={`repeat-${selectedBatch.id}`} academy={academy} timezone={timezone} batch={selectedBatch.id} batchName={selectedBatch.name} room={selectedBatch.room ?? ''} templateSlot={repeatTemplates} />
        <Button label="Make-up classes" soft disabled={locked} onPress={() => { setBatchPage('makeup'); onViewChange(); }} />
        <AnnounceSendCard key={`announce-${selectedBatch.id}`} batch={selectedBatch.id} />
        <RescheduleHistoryCard key={`moves-${selectedBatch.id}`} academy={academy} batch={selectedBatch.id} timezone={timezone} />
        <TeachingPathCard key={selectedBatch.id} academy={academy} batch={selectedBatch.id} />
        {ownerTools && <Button label={`Archive batch ${selectedBatch.name}`} soft disabled={locked} onPress={() => setArchiveBatchTarget(selectedBatch)} />}
        <Button label="Back to batches" soft disabled={locked} onPress={() => { setActiveBatch(null); onViewChange(); }} />
      </> : <>
        {data && !displayedBatches.length && <Text style={s.body}>{data.batches.length?'Your earlier batches are archived. Open Archived batches to review them.':(ownerTools ? 'No batches yet. Create your first teaching group.' : 'No batches assigned to you yet. Ask the academy owner to add you to a batch.')}</Text>}
        {displayedBatches.map(batch => <View key={batch.id} style={s.card}><Text style={s.title}>{batch.name}</Text>
          {!!batch.archived_at && <Text style={s.body}>Archived · read only</Text>}
          <Text style={s.body}>{batch.room || 'Location not set'} · {data ? batchStudents(data, batch.id, today).length : 0} active students</Text>
          {!batch.archived_at && <Button label={`See your batch ${batch.name}`} disabled={working} onPress={() => { setActiveBatch(batch.id); setAddingMembers(false); onViewChange(); }} />}
          {ownerTools && !!batch.archived_at && <Button label={`Restore batch ${batch.name}`} soft disabled={locked} onPress={() => { void confirmRestoreBatch(batch); }} />}
        </View>)}
        {ownerTools && <Button label="Create a batch" soft disabled={!data || loading || working} onPress={() => editBatch()} />}
        {ownerTools && !showAllBatches && <Button label="Archived batches" soft disabled={loading || working} onPress={()=>{void loadAllBatches();}} />}
        {ownerTools && showAllBatches && <Button label="Hide archived batches" soft disabled={loading || working} onPress={()=>setShowAllBatches(false)} />}
      </>}

      <ConfirmDialog visible={archiveBatchTarget !== null} title={`Archive ${archiveBatchTarget?.name ?? 'batch'}?`}
        message="The batch leaves the active list and takes no new classes. Students, attendance and fee history are kept, and you can restore it any time."
        confirmLabel="Confirm archive batch" cancelLabel="Keep batch" busy={busy || settling} onConfirm={() => { void confirmArchiveBatch(); }} onCancel={() => setArchiveBatchTarget(null)} />
      <ConfirmDialog visible={archiveTarget !== null} title={`Archive ${archiveTarget?.name ?? 'student'}?`}
        message="The student leaves the active list. Their attendance, observations, and fee records are retained."
        confirmLabel="Confirm archive" cancelLabel="Cancel archive" busy={busy || settling} onConfirm={() => { void confirmArchive(); }} onCancel={() => setArchiveTarget(null)} />
    </>}
  </View>;
}

const s = StyleSheet.create({
  formSectionTitle: {fontSize:15.5,fontWeight:'700',color:c.text,paddingTop:16,borderTopWidth:1,borderTopColor:c.border},
  levelChoices:{flexDirection:'row',flexWrap:'wrap',gap:6},levelChoice:{minHeight:44,paddingHorizontal:11,paddingVertical:9,borderWidth:1,borderColor:c.outline,borderRadius:11,justifyContent:'center',backgroundColor:c.raised},
  profileHero:{backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:18,padding:14,gap:12,alignItems:'center'},profileAvatar:{width:64,height:64,borderRadius:32},profileInitial:{fontSize:26,fontWeight:'800',color:c.black},profileName:{fontSize:24,fontWeight:'700',letterSpacing:-0.8,color:c.text},profileTags:{flexDirection:'row',flexWrap:'wrap',gap:6,justifyContent:'center'},profileTag:{color:c.text,backgroundColor:c.raised,borderRadius:999,paddingHorizontal:9,paddingVertical:4,fontSize:10.5,fontWeight:'800'},
  studentHeading: { flexDirection: 'row', gap: 11, alignItems: 'center' }, smallAvatar: {width:34,height:34,borderRadius:17}, initialAvatar: {width:34,height:34,borderRadius:17,backgroundColor:c.sky,alignItems:'center',justifyContent:'center'}, initial:{fontSize:12,fontWeight:'800',color:c.black},
  batchHero: { backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:18,padding:14,gap:12 }, heroTitle: { color:c.text,fontSize:24,fontWeight:'700',letterSpacing:-0.8 }, heroBody: { color:c.muted,fontSize:12.5,lineHeight:19 },
  root: { gap:16 }, kicker: { color:c.sky,fontSize:10,letterSpacing:1.5,fontWeight:'800' },
  heading: { fontSize:30,lineHeight:31.5,fontWeight:'700',letterSpacing:-1.2,color:c.text },
  title: { fontSize:15.5,fontWeight:'700',letterSpacing:-0.2,color:c.text }, body: { color:c.muted,fontSize:13,lineHeight:20 },
  enrolment: { gap:8,paddingBottom:6 }, grow: { flex:1 },
  studentRow: { flexDirection:'row',alignItems:'center',gap:10 }, rowText: { flex:1,gap:3 },
  overdueChip: { color:c.rose,fontSize:11.5,fontWeight:'700',borderWidth:1,borderColor:c.rose,borderRadius:999,paddingHorizontal:8,paddingVertical:3 }, chevron: { color:c.muted,fontSize:22 },
  card: { padding:14,gap:14,borderRadius:18,borderWidth:1,borderColor:c.border,backgroundColor:c.surface },
  tabs: { flexDirection:'row',gap:7,flexWrap:'wrap' }, chips: { flexDirection:'row',flexWrap:'wrap',gap:7 },
  chip: { paddingHorizontal:12,paddingVertical:8,borderRadius:999,backgroundColor:c.surface,borderColor:c.surface,borderWidth:1,minHeight:44,justifyContent:'center' },
  field: { gap:7 }, label: { color:c.muted,fontWeight:prototypeWeight(750),fontSize:12 },
  input: { paddingHorizontal:11,paddingVertical:10,minHeight:44,borderWidth:1,borderColor:c.border,borderRadius:12,fontSize:13,color:c.text,backgroundColor:c.raised },
  button: { paddingVertical:13,paddingHorizontal:16,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:14,backgroundColor:c.white },
  buttonText: { color:c.black,fontSize:13.5,fontWeight:'800' }, soft: { backgroundColor:c.raised }, softText: { color:c.text },
  error: { padding:12,borderRadius:12,color:c.rose,backgroundColor:c.raised,lineHeight:20,fontSize:13 },
  notice: { padding:12,borderRadius:12,color:c.sky,backgroundColor:c.raised,lineHeight:20,fontSize:13 },
  check: { padding:12,minHeight:44,borderWidth:1,borderColor:c.outline,borderRadius:12,gap:5,backgroundColor:c.raised },
  selected: { backgroundColor:c.white,borderColor:c.white },selectedText:{color:c.black},caption: { color:c.muted,fontSize:11.5,lineHeight:17 },
});
