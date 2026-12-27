import type { ReplacementSlot } from './replacementSlots';
import { slotToDraftTimes } from './scheduleChangeModelV4plus';
import { prototypeFontFamily, prototypeWeight } from '../ui/prototypeTheme';
import { coachColors as c } from '../ui/coachTheme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { randomUUID } from 'expo-crypto';
import type { Academy } from '../auth/AuthProvider';
import { ClassMediaPanel } from '../class-media/ClassMediaPanel';
import { SelectField } from '../ui/SelectField';
import { saveBatch } from '../roster/service';
import type { BatchDraft } from '../roster/model';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { notifyFamilies } from '../today/pushNotify';
import { childNamesOf, classNameForFamilies } from '../shared/childNames';
import { sayWhyNot, tooMany } from '../shared/nameAnswers';
import { tellFamilies } from '../v6/classes/service';
import { NOBODY, tellChange } from './tell';
import { changeNotice, holidayNotices, noticeSummary, NOTE_LIMIT, upcoming, type Notice } from './scheduleNotice';
import { supabase } from '../auth/client';
import { canRemindClass, classReminder } from './classReminder';
import { canRestore, holidayMessage, holidayTargets, withStatus } from './holiday';
import { useFeedbackMessage } from '../ui/ActionFeedback';
import { attendanceDrafts } from './localDrafts';
import { ClassSafetyCard } from '../safety/ClassSafetyCard';
import { SafetyBadge, SafetyFlagsNotice, useSafetyFlags } from '../safety/SafetyIndicator';
import { ClassCloseKit } from '../classshare/ClassCloseKit';
import type { AttendanceDraft, ClassContext, ClassDraft, ClassSession, Mark, Marks } from './model';
import { classValues, completeMarks, MARKS, eligibleStudents, fingerprint, localParts, sameMarks } from './model';
import { CorrectionBox, HistoryPanel } from './AttendanceCorrection';
import { changedMarks, correctionProblem } from './history';
import { cancelNote, cancelProblem, affectedFamiliesText, savedAttendanceWarning, CANCEL_REASON_MAX } from './cancel';
import { instructorFor, instructorLine, instructorProblem } from './instructor';
import { NOT_TOLD, QUEUED_ONCE, backOnNotice, RESTORED, RESTORE_ASK, RESTORE_NOT_TOLD, RESTORE_SEND, noticeHeld, sendNoticeLabel } from './cancelNotice';
import { noticeKey } from './unwell';
import { cancelClass, setClassInstructor, classFailure, correctAttendance, loadAttendance, loadBatchHistory, loadClasses, loadScheduleOverview, loadSessionSignals, saveAttendance, saveClass } from './service';
import { ATTENDANCE_NOT_YET, OVERVIEW_CAP, attendanceOpen, classChip, classSubtitle, dateStrip, dayLabel, missingAttendance, weeklyRhythm } from './scheduleView';
import { RepeatClassesCard } from './RepeatClassesCard';
import { HolidaysCard } from '../holidays/HolidaysCard';
import { fillLabel, suggestedMarks } from './smartDefaults';
import { rosterReview, unmarkedProblem } from './attendanceRules';
import { decideSave, reconnectPrompt } from './offlineSave';
import { useOnline } from '../ui/useOnline';
import { marksFromSignals, signalFillLabel, signalHint } from './signalSuggestions';
import { holidayHint, nationalHoliday } from './nationalHolidays';
import { useShowsOwnerSetup } from '../today/ownerSetup';

function Button({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[s.button, disabled && s.disabled]}><Text style={s.buttonText}>{title}</Text></Pressable>;
}
function Field({ label, value, onChange, disabled = false }: { label: string; value: string; onChange: (text: string) => void; disabled?: boolean }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text>{Platform.OS === 'web' && /date|time/.test(label.toLowerCase()) ? React.createElement('input', { type: /date/i.test(label) ? 'date' : 'time', 'aria-label': label, value, disabled, onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value), style: { minHeight:44,width:'100%',boxSizing:'border-box',border:`1px solid ${c.border}`,borderRadius:12,padding:'10px 11px',fontSize:13,fontFamily:`${prototypeFontFamily}, system-ui, -apple-system, sans-serif`,backgroundColor:c.raised,color:c.text,colorScheme:'dark' } }) : <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} editable={!disabled} autoCapitalize="none" autoCorrect={false} maxLength={100} style={s.input} />}</View>;
}
// QA-DEF-2203: Space selects a focused radio as Enter does (ARIA radio pattern). Web only; native uses the accessibility action.
const spaceSelects = (select: () => void) => ({ onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); select(); } } }) as object;
type Active = { session: ClassSession; marks: Marks; saved: Marks; local: boolean };

// Form state stays here; model/service/draft modules own conversion, API access
// and device persistence. One active device draft prevents silent replacement.
const withClass = (s: ClassSession, status: ClassSession['status']) => ({ status, starts_at: s.starts_at });
export function ClassesScreen({ academy, owner, initialBatch, initialSession, initialSlot, timeEntry, onWriteFeedback, startWithCreate = false, onDirtyChange, onBusyChange, onViewChange }: {
  academy: Academy; owner: string; initialBatch?: string; initialSession?: string; initialSlot?: ReplacementSlot; timeEntry?: (sessionId: string) => React.ReactNode; onWriteFeedback?: (session:ClassSession,students:string[])=>void; startWithCreate?: boolean; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; onViewChange: () => void;
}) {
  const today = localParts(new Date().toISOString(), academy.timezone).date;
  const ownerTools = useShowsOwnerSetup(); // #107 (QA-DEF-1507): Coach-role staff do not get owner-only schedule setup actions
  const safety = useSafetyFlags(academy.id); // indicator only (ids), never the note text
  const [date, setDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [context, setContext] = useState<ClassContext | null>(null);
  const [draft, setDraft] = useState<ClassDraft | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [batchDraft, setBatchDraft] = useState<BatchDraft | null>(null);
  const launch = useRef(startWithCreate);
  const sessionLaunch=useRef(initialSession);
  const saving = useRef(false);
  const [active, setActive] = useState<Active | null>(null);
  const [deviceDraft, setDeviceDraft] = useState<AttendanceDraft | null>(null);
  const [conflict, setConflict] = useState<AttendanceDraft | null>(null);
  const [replaceWith, setReplaceWith] = useState<string | null>(null);
  const [discard, setDiscard] = useState(false);
  const [discardStored, setDiscardStored] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const online = useOnline();
  const wasOnline = useRef(true);
  const [holidayAsk, setHolidayAsk] = useState(false);
  const [usual, setUsual] = useState<Marks>({});
  const [correctionReason, setCorrectionReason] = useState('');
  const [cancelling, setCancelling] = useState<{ session: ClassSession; reason: string } | null>(null);
  const [signalMarks, setSignalMarks] = useState<Marks>({});
  const openedSession = useRef('');
  const [familyNote, setFamilyNote] = useState('');
  const [overview, setOverview] = useState<ClassSession[] | null>(null);
  const [overviewFailed, setOverviewFailed] = useState(false);
  const [panel, setPanel] = useState<'jump' | 'holidays' | 'repeat' | null>(null);
  const [repeatBatch, setRepeatBatch] = useState('');
  const [unsent, setUnsent] = useState<Notice[]>([]), [whyUnsent, setWhyUnsent] = useState('');
  const [cancelledHere, setCancelledHere] = useState<ReadonlySet<string>>(new Set()), [sentHere, setSentHere] = useState<ReadonlySet<string>>(new Set());
  // QA-DEF-2602: restored classes whose families were told about the cancel, with the "on again" notice the coach may choose to send.
  const [restoredHere, setRestoredHere] = useState<ReadonlySet<string>>(new Set()); // put on again here, and families still have to hear it: the words are made from the class as it is now
  const [wordsStop, setWordsStop] = useState<ReadonlySet<string>>(new Set()); // cancelled with words that may name a child: the same words can never go (QA-DEF-13726)
  const [toldBack, setToldBack] = useState<ReadonlySet<string>>(new Set()); // told here that it is on again
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useFeedbackMessage('info', 'Update');
  // QA-DEF-2210: after an attendance save or correction, keyboard focus moves to the confirmation instead of falling to the page root.
  const noticeRef = useRef<{ focus?: () => void } | null>(null), [focusNotice, setFocusNotice] = useState(0);
  useEffect(() => { if (focusNotice) noticeRef.current?.focus?.(); }, [focusNotice]);
  const [error, setError] = useFeedbackMessage('error', 'Action needs attention');
  const generation = useRef(0);
  const scope = (session: string) => ({ owner, academy: academy.id, session });

  /** A word in it may be a child's name, which this screen cannot ask about: trying again would never help. */
  const stopped = async (e: unknown, session: ClassSession, text: string) => { const why = await sayWhyNot(supabase as never, e, { batch: session.batch_id, student: null }, text); return why && `Families have not been told. ${why}`; };
  // Tells linked families through the existing batch announcement (SN-01..09). Returns the notices that failed.
  async function sendNotices(list: Notice[]): Promise<Notice[]> {
    const failed: Notice[] = []; setWhyUnsent('');
    for (const n of list) {
      try {
        if (n.key) { n.reached = await tellChange(n.batchId, n.sessions ?? [], n.message, n.key, n.fresh); continue; }
        // Only the reminder has no key: the same words within a day say nothing new, so the server's refusal means that families have it (#116).
        const r = await supabase!.rpc('post_batch_announcement', { target_batch: n.batchId, message: n.message }), rec = (r.error ?? {}) as { code?: unknown; status?: unknown };
        if (String(rec.code ?? '') === '23505' || Number(rec.status ?? 0) === 409) continue;
        if (r.error) throw r.error; void notifyFamilies(n.batchId, n.message);
      }
      catch (e) { failed.push(n); const why = await sayWhyNot(supabase as never, e, { batch: n.batchId, student: null }, n.message); if (why) setWhyUnsent(why); }
    }
    setUnsent(failed); return failed;
  }
  const summary = (all: Notice[], failed: Notice[]) => { const none = all.filter(n => n.reached === 0).length; return `${noticeSummary(all.length - failed.length - none, failed.length)}${none ? ` ${NOBODY}` : ''}`.trim(); };
  async function remind(s: ClassSession) {
    if (saving.current) return; saving.current = true; setBusy(true); setError(''); setNotice('');
    const failed = await sendNotices([{ batchId: s.batch_id, message: classReminder(batchNames()[s.batch_id] ?? 'Class', s, academy.timezone, new Date()) }]);
    if (failed.length) setError('The reminder could not be sent. Use "Send notice to families" to retry.'); else setNotice('Families notified.', { kind: 'success', title: 'Reminder sent' });
    saving.current = false; setBusy(false);
  }
  // S-34 (v4): the cancel notice waits for the coach. One tap sends it once (same key, send_batch_announcement), in the app only, then the stored state flips.
  async function sendCancelNotice(session: ClassSession) {
    if (saving.current) return; saving.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const n = changeNotice({ ...session, status: 'scheduled' }, withStatus(session, 'cancelled', academy.timezone), batchNames()[session.batch_id] ?? 'Class', session.starts_at, academy.timezone, new Date(), cancelNote(session.cancel_reason ?? ''), undefined, context?.students);
      if (n) {
        // Message and mark in one step, as in V6: cancelled, back on and cancelled again with the same words is a new message (QA-DEF-13761, 13771).
        const r = await tellFamilies({ id: session.id, batchId: session.batch_id, session: withClass(session, 'cancelled') }, n.message, Date.now()); if (r.recipients === 0) { setError(NOBODY); return; }
      }
      setSentHere(x => new Set(x).add(session.id)); setNotice(QUEUED_ONCE, { kind: 'success', title: 'Notice sent' });
    } catch (e) { const why = await stopped(e, session, cancelNote(session.cancel_reason ?? '')); if (why && !tooMany(e)) setWordsStop(x => new Set(x).add(session.id)); setError(why ?? 'The notice could not be sent, so families have not been told. Tap Send notice again.'); }
    finally { saving.current = false; setBusy(false); }
  }
  // S-34 / QA-DEF-2602: restore sends nothing by itself. If families were told about the cancel, the coach chooses to tell them it is on again;
  // that notice goes once (send_batch_announcement, same per-class key on a retry), in the app only.
  async function restoreClass(session: ClassSession) {
    if (saving.current) return; saving.current = true; setBusy(true); setError(''); setNotice('');
    const told = session.notice_state === 'sent' || sentHere.has(session.id);
    try {
      const after = withStatus(session, 'scheduled', academy.timezone);
      await saveClass(academy.id, after, academy.timezone);
      setRestoredHere(x => { const y = new Set(x); if (told) y.add(session.id); else y.delete(session.id); return y; });
      for (const set of [setSentHere, setWordsStop]) set(x => { const y = new Set(x); y.delete(session.id); return y; }); setCancelledHere(x => { const y = new Set(x); y.delete(session.id); return y; });
      setToldBack(x => { const y = new Set(x); y.delete(session.id); return y; }); setNotice(RESTORED, { kind: 'success', title: 'Class restored' });
    } catch (failure) { setError(classFailure(failure, 'The class was not restored. Refresh and retry.')); onViewChange(); }
    finally { saving.current = false; setBusy(false); await reload(); }
  }
  async function sendRestoreNotice(session: ClassSession, n: Notice) {
    if (saving.current) return; saving.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const r = await tellFamilies({ id: session.id, batchId: session.batch_id, session: withClass(session, 'scheduled') }, n.message, Date.now()); if (r.recipients === 0) { setError(NOBODY); onViewChange(); return; }
      setToldBack(x => new Set(x).add(session.id)); setRestoredHere(x => { const y = new Set(x); y.delete(session.id); return y; }); setNotice(QUEUED_ONCE, { kind: 'success', title: 'Notice sent' });
    } catch (e) { setError(await stopped(e, session, n.message) ?? RESTORE_NOT_TOLD); onViewChange(); }
    finally { saving.current = false; setBusy(false); }
  }
  // SN-06: only once the page has finished reloading (the button waits), and once however often it is tapped.
  async function retryNotices() {
    if (saving.current) return; saving.current = true; setBusy(true);
    const failed = await sendNotices(unsent); saving.current = false; setBusy(false);
    if (!failed.length) { if (unsent.some(n => n.reached === 0)) setError(NOBODY); else setNotice('Families notified.', { kind: 'success', title: 'Notice sent' }); }
  }
  // P5-6: cancel one class with a reason. Nothing is sent at cancel time (S-34, v4): the class shows that families have not been told until the coach sends the notice.
  async function confirmCancel() {
    if (!cancelling || saving.current) return;
    const problem = cancelProblem(cancelling.reason); if (problem) { setError(problem); onViewChange(); return; }
    const target = cancelling.session, reason = cancelling.reason.trim();
    saving.current = true; setBusy(true); setError(''); setNotice('');
    try {
      await cancelClass(target.id, reason); setCancelling(null); setCancelledHere(x => new Set(x).add(target.id)); setSentHere(x => { const y = new Set(x); y.delete(target.id); return y; });
      setNotice('Class cancelled. Nothing has been sent to families yet.', { kind: 'success', title: 'Class cancelled' });
      saving.current = false; setBusy(false); await reload();
    } catch (failure) { saving.current = false; setBusy(false); setError(classFailure(failure, 'The class was not cancelled. Your reason is kept on this screen; retry.')); onViewChange(); }
  }
  // As families read them: a class name with a child in it becomes "your class" (V6-R-26).
  const batchNames = () => Object.fromEntries((context?.batches ?? []).map(b => [b.id, classNameForFamilies(b.name, childNamesOf(context?.students ?? []))]));
  async function setStatus(sessions: ClassSession[], status: ClassSession['status'], done: string, holiday = false) {
    if (saving.current) return;
    saving.current = true; setBusy(true); setError(''); setNotice('');
    const saved: ClassSession[] = []; let failure: unknown = null;
    // Cancelling always carries a reason (P5-6): holidays use "Holiday" plus the optional note; nothing cancels through the plain class save.
    const holidayReason = `Holiday${familyNote.trim() ? `: ${familyNote.trim()}` : ''}`.slice(0, CANCEL_REASON_MAX);
    try { for (const s of sessions) { if (status === 'cancelled') await cancelClass(s.id, holidayReason); else await saveClass(academy.id, withStatus(s, status, academy.timezone), academy.timezone); saved.push(s); } }
    catch (e) { failure = e; }
    const now = new Date(); const names = batchNames();
    const asIs = (s: ClassSession) => ({ id: s.id, status, starts_at: s.starts_at }), pressed = Date.now();
    // One key for this press: the same day marked again after it was put back is a new notice (QA-DEF-13761). Its classes count as told with it, also after a lost answer (QA-DEF-13771).
    const notices: Notice[] = (holiday ? holidayNotices(saved, names, academy.timezone, now, familyNote).map(n => ({ ...n, sessions: saved.filter(s => s.batch_id === n.batchId && upcoming(s.starts_at, now)).map(asIs) }))
      : saved.flatMap(s => { const n = changeNotice(s, withStatus(s, status, academy.timezone), names[s.batch_id] ?? 'Class', s.starts_at, academy.timezone, now, familyNote, undefined, context?.students); return n ? [{ ...n, sessions: [asIs(s)] }] : []; }))
      .map(n => ({ ...n, key: noticeKey(n.batchId, `${n.sessions.map(s => s.id).join()}|${pressed}`, n.message) }));
    const failed = await sendNotices(notices);
    if (status === 'cancelled') setSentHere(x => new Set([...x, ...notices.filter(n => !failed.includes(n) && n.reached !== 0 /* nobody is connected: nobody was told (QA-DEF-13773) */).flatMap(n => n.sessions!.map(s => s.id))]));
    const told = summary(notices, failed);
    saving.current = false; setBusy(false);
    // #117: reload BEFORE setting error/notice so reload()'s setError('') never wipes out the failure banner.
    await reload();
    if (failure) setError(classFailure(failure, 'The schedule change could not be saved. Refresh and retry.') + (saved.length ? ` ${saved.length} of ${sessions.length} were saved. ${told}` : ''));
    else { setNotice(`${done} ${told}`.trim(), { kind: failed.length ? 'info' : 'success', title: 'Schedule updated' }); setFamilyNote(''); }
  }
  const reload = useCallback(async () => {
    const version = ++generation.current; setLoading(true); setError('');
    try {
      const data = await loadClasses(academy.id, selectedDate, academy.timezone);
      if (version !== generation.current) return false;
      setContext(data);
      // Weekly rhythm and Missing attendance read a wider window; a failure here never blocks the day's classes.
      void loadScheduleOverview(academy.id, new Date().toISOString()).then(rows => { if (version === generation.current) { setOverview(rows); setOverviewFailed(false); } })
        .catch(() => { if (version === generation.current) { setOverview(null); setOverviewFailed(true); } });
      let complete = true;
      try {
        const local = await attendanceDrafts.read();
        if (version === generation.current) setDeviceDraft(local?.owner === owner && local.academy === academy.id ? local : null);
      } catch { complete = false; if (version === generation.current) setError(classFailure(null, 'Saved device drafts could not be read. Online classes are still available.')); }
      return complete && version === generation.current;
    } catch (failure) { if (version === generation.current) setError(classFailure(failure, 'Classes could not be loaded. Check the connection and refresh.')); return false; }
    finally { if (version === generation.current) setLoading(false); }
  }, [academy.id, academy.timezone, owner, selectedDate]);
  useEffect(() => { if (online && !wasOnline.current && active?.local) setNotice(reconnectPrompt({ hasDraft: true }).text); wasOnline.current = online; }, [online]); // S-19: reconnect asks to review, never sends
  useEffect(() => { void reload(); return () => { generation.current++; }; }, [reload]);
  useEffect(() => {
    if (context && launch.current) { launch.current = false; edit(); }
    if (context && sessionLaunch.current) {const id=sessionLaunch.current;sessionLaunch.current=undefined;void openAttendance({id});}
  }, [context]);
  useEffect(() => { onDirtyChange(dirty || !!batchDraft); return () => onDirtyChange(false); }, [dirty, batchDraft, onDirtyChange]);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(onViewChange, [draft?.id, active?.session.id, onViewChange]);

  function close() { setCancelling(null); setBatchDraft(null); setDraft(null); setActive(null); setCorrectionReason(''); setConflict(null); setDirty(false); setDiscard(false); setError(''); onViewChange(); }
  function back() { if (dirty || batchDraft) setDiscard(true); else { close(); void reload(); } }
  function edit(session?: ClassSession) {
    // A chosen "Need a different time?" suggestion prefills a NEW class; the coach reviews and saves it (4.07).
    const slot = !session && initialSlot ? slotToDraftTimes(initialSlot) : null;
    const start = session ? localParts(session.starts_at, academy.timezone) : slot ? { date: slot.startDate, time: slot.startTime } : { date: selectedDate, time: '16:00' };
    const end = session ? localParts(session.ends_at, academy.timezone) : slot ? { date: slot.endDate, time: slot.endTime } : { date: selectedDate, time: '17:00' };
    setDraft({ id: session?.id ?? randomUUID(), batch: session?.batch_id ?? initialBatch ?? initialSlot?.batchId ?? (context?.batches.filter(b => !b.archived_at).length === 1 ? context.batches.find(b => !b.archived_at)!.id : ''), startDate: start.date, startTime: start.time,
      endDate: end.date, endTime: end.time, room: session?.room ?? context?.batches.find(b => b.id === (initialBatch ?? initialSlot?.batchId ?? (context.batches.filter(b => !b.archived_at).length === 1 ? context.batches.find(b => !b.archived_at)!.id : '')))?.room ?? '', status: session?.status ?? 'scheduled', instructor: session?.instructor ?? '' });
    setAdvanced(!!session); setBatchDraft(null); setDirty(false); setNotice(''); setError('');
  }
  function update(field: keyof ClassDraft, value: string) { setDraft(current => current ? { ...current, [field]: value } : current); setDirty(true); }
  async function createTeachingBatch() {
    if (!batchDraft || saving.current) return;
    if (!batchDraft.name.trim() || batchDraft.name.trim().length > 100) { setError('Enter a batch name, up to 100 characters.'); return; }
    saving.current = true; setBusy(true); setError('');
    try {
      await saveBatch(academy.id, batchDraft);
      const created = { id: batchDraft.id, name: batchDraft.name.trim(), room: batchDraft.room.trim(), monthly_fee_paise: 0, archived_at: null };
      setContext(value => value ? { ...value, batches: [...value.batches.filter(b => b.id !== created.id), created] } : value);
      setDraft(value => value ? { ...value, batch: created.id, room: value.room || created.room } : value);
      setDirty(true); setBatchDraft(null); setNotice('Batch created and selected. Choose the class time and save.');
    } catch (failure) {
      // The server refuses a batch name already in use (23505, P28 #339 review); that is not a connection problem to retry.
      const code = failure && typeof failure === 'object' && 'code' in failure ? String((failure as { code?: unknown }).code ?? '') : '';
      setError(code === '23505' ? 'A class with this name already exists.' : 'The batch save could not be confirmed. Keep your entries and retry.');
    }
    finally { saving.current = false; setBusy(false); }
  }
  async function saveSession() {
    if (!draft || busy || saving.current) return;
    try { classValues(draft, academy.timezone); } catch (failure) { setError(failure instanceof Error ? failure.message : 'Check class details.'); onViewChange(); return; }
    const instructorIssue = instructorProblem(draft.instructor ?? ''); if (instructorIssue) { setError(instructorIssue); onViewChange(); return; }
    saving.current = true; setBusy(true); setError(''); setNotice('');
    try { await saveClass(academy.id, draft, academy.timezone); const nextDate = draft.startDate; close();
      // The instructor is saved only when it changed, so a database without the P5 update keeps saving classes as before.
      const previousInstructor = (context?.sessions.find(s => s.id === draft.id)?.instructor ?? '').trim(); let instructorFailed = false;
      if ((draft.instructor ?? '').trim() !== previousInstructor) { try { await setClassInstructor(draft.id, draft.instructor ?? ''); } catch { instructorFailed = true; } }
      const before = context?.sessions.find(s => s.id === draft.id); const notices = changeNotice(before, draft, batchNames()[draft.batch] ?? 'Class', classValues(draft, academy.timezone).starts, academy.timezone, new Date(), familyNote, undefined, context?.students);
      // Its own key: moved away, back and to the same hour again is told each time; put on again, the class knows that families have heard it (QA-DEF-13783, 13789).
      if (notices && before) Object.assign(notices, { key: noticeKey(notices.batchId, `${draft.id}|${Date.now()}`, notices.message), fresh: before.status === 'scheduled', sessions: draft.batch === before.batch_id ? [{ id: draft.id, status: draft.status, starts_at: classValues(draft, academy.timezone).starts }] : [] });
      const failed = notices ? await sendNotices([notices]) : [], told = notices ? summary([notices], failed) : '';
      setNotice(`Class saved. ${draft.startDate} ${draft.startTime} – ${draft.endDate} ${draft.endTime} (${academy.timezone}). ${told}${instructorFailed ? ' The instructor name could not be saved; open Edit class to try again.' : ''}`.trim(), { kind: instructorFailed ? 'info' : 'success', title: 'Class saved' }); setFamilyNote(''); setDate(nextDate); setSelectedDate(nextDate); await reload(); }
    catch (failure) { setError(classFailure(failure, 'The class save could not be confirmed. Keep your entries and retry. Once attendance is recorded, class times are protected.')); onViewChange(); }
    finally { saving.current = false; setBusy(false); }
  }
  function visibleMarks(session: ClassSession, marks: Marks, data = context) {
    const ids = new Set(data ? eligibleStudents(data, session, academy.timezone).map(s => s.id) : []);
    return Object.fromEntries(Object.entries(marks).filter(([id]) => ids.has(id))) as Marks;
  }
  async function openAttendance(session: Pick<ClassSession, 'id'>, discardOther = false) {
    if (busy || !context) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const stored = await attendanceDrafts.read();
      let local = stored?.owner === owner && stored.academy === academy.id ? stored : null;
      if (local && local.session !== session.id) {
        if (!discardOther) { setDeviceDraft(local); setReplaceWith(session.id); return; }
        await attendanceDrafts.clear(scope(local.session)); local = null; setDeviceDraft(null);
      }
      const loaded = await loadAttendance(academy.id, session.id);
      if (loaded.session.status === 'cancelled') throw new Error('Cancelled class');
      if (!attendanceOpen(loaded.session, new Date().toISOString(), academy.timezone)) { setError(ATTENDANCE_NOT_YET); onViewChange(); return; } // QA-DEF-2601; the server refuses too (22023)
      const latest = await loadClasses(academy.id, localParts(loaded.session.starts_at, academy.timezone).date, academy.timezone);
      setContext(latest);
      const saved = visibleMarks(loaded.session, loaded.marks, latest);
      const value: Active = { session: loaded.session, marks: saved, saved, local: false };
      if (local) {
        const marks = visibleMarks(loaded.session, local.marks, latest);
        if (fingerprint(loaded.session) === local.fingerprint && completeMarks(marks, latest, loaded.session, academy.timezone) && sameMarks(marks, saved)) {
          await attendanceDrafts.clear(scope(session.id)); setDeviceDraft(null); setNotice('Your earlier attendance save is already recorded on the server.', { kind: 'success', title: 'Attendance confirmed' });
        } else if (fingerprint(loaded.session) !== local.fingerprint || local.revision !== loaded.session.attendance_revision) {
          setConflict(local);
        } else { value.marks = marks; value.local = true; setNotice('Unsent attendance draft restored from this device. Review and save to your class.'); }
      }
      openedSession.current = loaded.session.id; setActive(value); setDirty(false); setUsual({}); setSignalMarks({}); setCorrectionReason('');
      if (loaded.session.attendance_revision === 0) void loadSessionSignals(academy.id, loaded.session.id).then(rows => openedSession.current === loaded.session.id && setSignalMarks(marksFromSignals(rows, eligibleStudents(latest, loaded.session, academy.timezone).map(x => x.id), {}))).catch(() => setSignalMarks({}));
      if (loaded.session.attendance_revision === 0) void loadBatchHistory(academy.id, loaded.session.batch_id, loaded.session.starts_at).then(h => openedSession.current === loaded.session.id && setUsual(suggestedMarks(h.sessions, h.marks, eligibleStudents(latest, loaded.session, academy.timezone).map(x => x.id), {}))).catch(() => setUsual({}));
    } catch (failure) { setError(classFailure(failure, 'Attendance could not be opened. Check the connection and class status. Your device draft is retained.')); }
    finally { setBusy(false); }
  }
  async function resumeDraft() {
    if (!deviceDraft || busy) return;
    await openAttendance({ id: deviceDraft.session });
  }
  async function changeMarks(marks: Marks) {
    if (!active || busy) return;
    setActive({ ...active, marks, local: true }); setDirty(true); setBusy(true); setError(''); setNotice('');
    const local: AttendanceDraft = { version: 1, ...scope(active.session.id), fingerprint: fingerprint(active.session),
      revision: active.session.attendance_revision, marks, savedAt: new Date().toISOString() };
    try {
      await attendanceDrafts.save(local); setDeviceDraft(local); setDirty(false);
      setNotice('Draft saved on this device. Not yet saved to your class.', { title: 'Device draft saved — not sent to class' });
    } catch { setError(classFailure(null, 'Your changes are only in memory because device storage failed. Keep this screen open and save online.')); }
    finally { setBusy(false); }
  }
  async function finishSaved(value: Active, revision: number) {
    setActive({ ...value, session: { ...value.session, attendance_revision: revision }, saved: value.marks, local: false });
    const count = (mark: Mark) => Object.values(value.marks).filter(saved => saved === mark).length;
    setDirty(false); setNotice(`Attendance saved to your class. Present: ${count('present')} · Late: ${count('late')} · Absent: ${count('absent')}${count('excused') ? ` · Excused: ${count('excused')}` : ''}.`, { kind: 'success', title: 'Attendance saved to class' });
    setFocusNotice(n => n + 1);
    // A cleanup failure must not misrepresent a confirmed server save as failed.
    try { await attendanceDrafts.clear(scope(value.session.id)); setDeviceDraft(null); }
    catch { setNotice('Attendance saved to your class. The old device draft could not be cleared; it will be compared when reopened.', { title: 'Attendance saved; device cleanup needs attention' }); }
  }
  async function submitAttendance() {
    if (!active || !context || busy) return;
    const offline = decideSave({ online, revision: active.session.attendance_revision });
    if (!offline.send) { setError(offline.message); onViewChange(); return; } // S-19: nothing sent, draft kept, no success message
    if (active.session.attendance_revision > 0) { // S-17: a saved class is never saved again; changes go through a correction with a reason
      try {
        const latestCtx = await loadClasses(academy.id, localParts(active.session.starts_at, academy.timezone).date, academy.timezone);
        if (rosterReview(eligibleStudents(context, active.session, academy.timezone).map(x => x.id), eligibleStudents(latestCtx, active.session, academy.timezone).map(x => x.id)).needsReview) { setContext(latestCtx); setError('The saved class, roster or attendance changed. Reopen the class and review before saving.'); onViewChange(); return; }
      } catch { /* unreadable roster: nothing is sent either way */ }
      setNotice('Attendance is already saved for this class. To change a mark, tap it and add a reason.'); onViewChange(); return;
    }
    if (!completeMarks(active.marks, context, active.session, academy.timezone)) { setNotice(''); /* QA-DEF-1901: the earlier device-draft note must not stay beside the refusal */ setError(unmarkedProblem(active.marks, context, active.session, academy.timezone) ?? 'Mark each enrolled student before saving (up to 500 students).'); onViewChange(); return; }
    setBusy(true); setError(''); setNotice('');
    // S-17: the roster is re-read first; a change since the class was opened needs a review, never a silent save.
    try {
      const latestCtx = await loadClasses(academy.id, localParts(active.session.starts_at, academy.timezone).date, academy.timezone);
      const latestSession = latestCtx.sessions.find(s => s.id === active.session.id);
      // #95: fail fast on stale attendance_revision or class details instead of hitting PostgREST retry timeouts.
      if (!latestSession || latestSession.attendance_revision !== active.session.attendance_revision || fingerprint(latestSession) !== fingerprint(active.session)) {
        setContext(latestCtx);
        setError('The saved class, roster or attendance changed. Reopen the class and review before saving.');
        onViewChange(); setBusy(false); return;
      }
      const review = rosterReview(eligibleStudents(context, active.session, academy.timezone).map(x => x.id), eligibleStudents(latestCtx, active.session, academy.timezone).map(x => x.id));
      if (review.needsReview) { setContext(latestCtx); setError('The roster changed while you were marking. Review it, then save again.'); onViewChange(); setBusy(false); return; }
    } catch { /* offline or unreadable roster: fall through; the server check still refuses a stale roster */ }
    try { const revision = await saveAttendance(active.session, active.marks); await finishSaved(active, revision); }
    catch (failure) {
      const code = failure && typeof failure === 'object' && 'code' in failure ? String(failure.code ?? '') : '';
      // An explicit server rejection is not an uncertain network outcome. It must
      // not become "saved" just because an older subset already has equal marks.
      if (code) { setError(classFailure(failure, 'Attendance was rejected. Your entries remain on this screen; reopen the class to review.')); onViewChange(); return; }
      // Read-only reconciliation handles a server commit whose response was lost.
      // Never automatically overwrite a newer revision with a stale local draft.
      try {
        const current = await loadAttendance(academy.id, active.session.id);
        const latest = await loadClasses(academy.id, localParts(current.session.starts_at, academy.timezone).date, academy.timezone);
        if (current.session.attendance_revision > active.session.attendance_revision && fingerprint(current.session) === fingerprint(active.session) && completeMarks(active.marks, latest, current.session, academy.timezone) && sameMarks(active.marks, current.marks)) await finishSaved({ ...active, session: current.session }, current.session.attendance_revision);
        else setError(classFailure(failure, 'Attendance was not confirmed. Your entries remain on this screen. Reopen saved attendance before retrying.'));
      } catch { setError(classFailure(failure, 'Attendance was not confirmed. Your entries remain on this screen. Reconnect and reopen saved attendance.')); }
      onViewChange();
    } finally { setBusy(false); }
  }
  // A saved class is corrected with a reason; every change lands in the class history (P5-2).
  async function submitCorrection() {
    if (!active || busy || saving.current) return;
    const changes = changedMarks(active.saved, active.marks), problem = correctionProblem(correctionReason);
    if (!changes.length) return;
    if (problem) { setError(problem); onViewChange(); return; }
    saving.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const revision = await correctAttendance(active.session, changes, correctionReason);
      setActive({ ...active, session: { ...active.session, attendance_revision: revision }, saved: active.marks, local: false }); setCorrectionReason(''); setDirty(false);
      setNotice(`Correction saved: ${changes.length} ${changes.length === 1 ? 'mark' : 'marks'} changed. The class history shows your reason.`, { kind: 'success', title: 'Correction saved' }); setFocusNotice(n => n + 1);
      try { await attendanceDrafts.clear(scope(active.session.id)); setDeviceDraft(null); } catch { /* the draft is compared when the class is reopened */ }
    } catch (failure) { setError(classFailure(failure, 'The correction was not saved. Your edits and reason remain on this screen. Check the class history before trying again.')); onViewChange(); }
    finally { saving.current = false; setBusy(false); }
  }
  async function discardDeviceDraft() {
    setBusy(true); setError(''); setNotice('');
    try { await attendanceDrafts.clear(); setDeviceDraft(null); setDiscardStored(false); setNotice('Device attendance draft discarded. Server records are unchanged.'); }
    catch { setError(classFailure(null, 'The device draft could not be cleared. Try again.')); }
    finally { setDiscardStored(false); setBusy(false); }
  }

  const students = active && context ? eligibleStudents(context, active.session, academy.timezone) : [];
  const batchName = (id: string) => context?.batches.find(batch => batch.id === id)?.name ?? 'Batch';
  const caption = (session: ClassSession) => { const start = localParts(session.starts_at, academy.timezone); const end = localParts(session.ends_at, academy.timezone); return `${start.date} ${start.time} – ${end.date === start.date ? '' : end.date + ' '}${end.time}`; };
  return <View style={s.root}>
    {(draft || active) && <Text style={s.kicker}>YOUR TEACHING SCHEDULE</Text>}
    <Text accessibilityRole="header" style={s.heading}>{draft ? 'Class details' : active ? 'Class attendance' : 'Schedule'}</Text>
    <Text style={s.body}>{draft || active ? `Dates and times use ${academy.timezone}.` : `Class sessions and repeating plans`}</Text>
    {!!notice && <View ref={noticeRef as never} {...({ tabIndex: -1 } as object)}><Text style={s.notice}>{notice}</Text></View>}
    {draft ? <View style={s.card}>
      <SelectField label="Class batch" value={draft.batch} disabled={busy || !!batchDraft} options={[{ value: '', label: 'Choose a batch' }, ...(context?.batches ?? []).filter(b => !b.archived_at || b.id === draft.batch).map(b => ({ value: b.id, label: b.name }))]} onChange={id => { update('batch', id); setDraft(value => value ? { ...value, room: context?.batches.find(b => b.id === id)?.room ?? value.room } : value); }} />
      {ownerTools && (!batchDraft ? <Button title="Create a batch here" disabled={busy} onPress={() => setBatchDraft({ id: randomUUID(), name: '', room: '', fee: '' })} /> : <View style={s.card}>
        <Field label="New teaching batch name" value={batchDraft.name} disabled={busy} onChange={name => setBatchDraft(value => value ? { ...value, name } : value)} />
        <Text style={s.body}>No fee setup required. Your class details stay here.</Text>
        <Button title="Create batch and use for class" disabled={busy} onPress={() => { void createTeachingBatch(); }} />
        <Button title="Cancel new batch" disabled={busy} onPress={() => setBatchDraft(null)} />
      </View>)}
      <Field label="Start date (YYYY-MM-DD)" value={draft.startDate} onChange={v => { setDraft(value => value ? { ...value, startDate: v, endDate: value.endDate === value.startDate ? v : value.endDate } : value); setDirty(true); }} disabled={busy} />
      <Field label="Start time (HH:MM, 24 hour)" value={draft.startTime} onChange={v => update('startTime', v)} disabled={busy} />
      <Field label="End time (HH:MM, 24 hour)" value={draft.endTime} onChange={v => update('endTime', v)} disabled={busy} />
      <Field label="Class room or location" value={draft.room} onChange={v => update('room', v)} disabled={busy} />
      <Field label="Instructor for this class (optional, leave blank to use the batch's)" value={draft.instructor ?? ''} onChange={v => update('instructor', v)} disabled={busy} />
      <Button title={advanced ? 'Hide extra class settings' : 'More class settings'} disabled={busy} onPress={() => setAdvanced(value => !value)} />
      {advanced && <>
      <Field label="End date (YYYY-MM-DD)" value={draft.endDate} onChange={v => update('endDate', v)} disabled={busy} />
      <Text style={s.label}>Class status</Text>
      {(draft.status === 'cancelled' ? ['scheduled', 'completed', 'cancelled'] as const : ['scheduled', 'completed'] as const).map(status => <Pressable key={status} accessibilityRole="radio" accessibilityLabel={`Class status ${status}`} accessibilityState={{ checked: draft.status === status, disabled: busy }} aria-checked={draft.status === status} disabled={busy} onPress={() => update('status', status)} {...spaceSelects(() => { if (!busy) update('status', status); })} style={[s.choice,draft.status===status&&s.selected]}><Text style={[s.choiceText,draft.status===status&&s.selectedText]}>{draft.status === status ? '●' : '○'} {status}</Text></Pressable>)}
      <Text style={s.body}>To cancel a class, use Cancel class on the class list: it asks for a reason and tells families.</Text>
      <Text style={s.body}>After attendance is recorded, class times are protected. Cancel the class and create a replacement to change its timing.</Text>
      </>}
      <Button title={busy ? 'Saving…' : 'Save class'} disabled={busy || !!batchDraft} onPress={() => { void saveSession(); }} />
      <Button title="Back to classes" disabled={busy} onPress={back} />
    </View> : active ? <View style={s.card}>
      <Text style={s.title}>{batchName(active.session.batch_id)}</Text><Text style={s.body}>{caption(active.session)}</Text>
      <SafetyFlagsNotice state={safety} />
      <ClassSafetyCard roster={students} />
      <ClassMediaPanel key={active.session.id} academy={academy.id} session={active.session.id} students={students} disabled={busy || !!conflict} onWorking={setBusy} />
      <Text style={s.body}>{active.local ? 'Unsent device draft' : 'Showing saved class attendance'} · {Object.keys(active.marks).length}/{students.length} marked</Text>
      {!students.length && <Text style={s.body}>No active students are enrolled for this class date.</Text>}
      {(() => { const fresh = Object.fromEntries(Object.entries(signalMarks).filter(([id]) => !active.marks[id])) as Marks; const n = Object.keys(fresh).length; return n > 0 && active.session.attendance_revision === 0 ? <><Text style={s.body}>{signalHint(fresh)}</Text><Button title={signalFillLabel(n)} disabled={busy || !!conflict} onPress={() => { void changeMarks({ ...active.marks, ...fresh }); }} /></> : null; })()}
      {(() => { const fresh = Object.fromEntries(Object.entries(usual).filter(([id]) => !active.marks[id] && !signalMarks[id])) as Marks; const n = Object.keys(fresh).length; return n > 0 && active.session.attendance_revision === 0 ? <><Text style={s.body}>Based on each child's last 5 classes. Nothing is saved until you tap Save.</Text><Button title={fillLabel(n)} disabled={busy || !!conflict} onPress={() => { void changeMarks({ ...active.marks, ...fresh }); }} /></> : null; })()}
      <Button title="Mark all present" disabled={busy || !students.length || students.length > 500 || !!conflict} onPress={() => { void changeMarks(Object.fromEntries(students.map(student => [student.id, 'present']))); }} />
      {students.map(student => <View style={s.student} key={student.id}><Text style={s.title}>{student.name}</Text><SafetyBadge state={safety} studentId={student.id} />
        <View style={s.row}>{MARKS.map(mark => <Pressable key={mark} accessibilityRole="radio" accessibilityLabel={`${student.name}: ${mark}`} accessibilityState={{ checked: active.marks[student.id] === mark, disabled: busy || !!conflict }} aria-checked={active.marks[student.id] === mark} disabled={busy || !!conflict} onPress={() => { void changeMarks({ ...active.marks, [student.id]: mark }); }} {...spaceSelects(() => { if (!busy && !conflict) void changeMarks({ ...active.marks, [student.id]: mark }); })} style={[s.choice,active.marks[student.id]===mark&&(mark==='present'?s.attendancePresent:mark==='late'?s.attendanceLate:mark==='excused'?s.attendanceExcused:s.attendanceAbsent)]}><Text style={[s.attendanceText,active.marks[student.id]===mark&&s.selectedText]}>{mark}</Text></Pressable>)}</View>
      </View>)}
      {active.session.attendance_revision > 0 && <CorrectionBox count={changedMarks(active.saved, active.marks).length} reason={correctionReason} onReason={setCorrectionReason} onSubmit={() => { void submitCorrection(); }} busy={busy || !!conflict} />}
      {active.session.attendance_revision > 0 && <HistoryPanel key={`${active.session.id}-${active.session.attendance_revision}`} academy={academy.id} session={active.session.id} names={Object.fromEntries((context?.students ?? []).map(student => [student.id, student.name]))} timezone={academy.timezone} />}
      {active.session.attendance_revision > 0 && changedMarks(active.saved, active.marks).length > 0 && <Text style={s.body}>You changed a saved mark. Add a reason above and tap Save correction with reason.</Text>}
      <Button title={busy ? 'Please wait…' : 'Save attendance to class'} disabled={busy || !students.length || !!conflict || (active.session.attendance_revision > 0 && changedMarks(active.saved, active.marks).length > 0)} onPress={() => { void submitAttendance(); }} />
      {onWriteFeedback&&<Button title="Write feedback for this class" disabled={busy||active.local||!!conflict||active.session.attendance_revision<1} onPress={()=>onWriteFeedback(active.session,students.filter(student=>active.saved[student.id]==='present'||active.saved[student.id]==='late').map(student=>student.id))} />}
      {!active.local && !conflict && active.session.attendance_revision >= 1 && <ClassCloseKit key={active.session.id} academy={academy} session={active.session} className={batchName(active.session.batch_id)} date={localParts(active.session.starts_at, academy.timezone).date} roster={students} allNames={context?.students.map(x => x.name)} marks={active.saved} />}
      <Button title="Reopen saved attendance" disabled={busy} onPress={() => { void openAttendance(active.session); }} />
      <Button title="Back to classes" disabled={busy || !!conflict} onPress={back} />
    </View> : <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip} accessibilityLabel="Pick a day">
        {dateStrip(today, selectedDate).map(day => <Pressable key={day.date} accessibilityRole="button" accessibilityLabel={day.label} aria-pressed={day.selected} accessibilityState={{ disabled: loading || busy }} disabled={loading || busy}
          onPress={() => { setSelectedDate(day.date); setDate(day.date); }} style={[s.dayChip, day.selected && s.dayChipOn]}><Text style={[s.dayChipText, day.selected && s.dayChipTextOn]}>{day.label}</Text></Pressable>)}
      </ScrollView>
      <Text style={s.section}>Weekly rhythm</Text>
      {overviewFailed ? <Text style={s.body}>Weekly rhythm and missing attendance could not be loaded. Pick a day above to see its classes, or reopen Schedule to retry.</Text>
        : !overview || !context ? <Text style={s.body}>Loading…</Text>
        : !weeklyRhythm(context.batches, overview, new Date().toISOString(), academy.timezone, overview.length >= OVERVIEW_CAP).length ? <Text style={s.body}>No batches yet. Add a class to create one.</Text>
        : <View style={s.list}>{weeklyRhythm(context.batches, overview, new Date().toISOString(), academy.timezone, overview.length >= OVERVIEW_CAP).map(row => <Pressable key={row.batch} accessibilityRole="button" accessibilityLabel={`${row.name}: ${row.next}`} disabled={!row.date || loading || busy} onPress={() => { if (row.date) { setSelectedDate(row.date); setDate(row.date); } }} style={s.item}>
          <View style={s.avatar}><Text style={s.avatarText}>{row.name.slice(0, 1).toUpperCase()}</Text></View><View style={s.itemBody}><Text style={s.itemTitle}>{row.name}</Text><Text style={s.itemSub}>{row.next}</Text></View></Pressable>)}</View>}
      {overview && overview.length >= OVERVIEW_CAP && <Text style={s.body}>Showing the first {OVERVIEW_CAP} classes of the last and next 30 days. Later classes may not be listed here.</Text>}
      {!context && !loading && !!error && <Button title="Retry" onPress={() => { void reload(); }} />}
      {unsent.length > 0 && <View style={s.card}><Text style={s.title}>Families have not been told yet</Text>{!!whyUnsent && <Text style={s.body}>{whyUnsent}</Text>}<Text style={s.body}>The schedule change is saved, but {unsent.length} {unsent.length === 1 ? 'notice' : 'notices'} could not be sent.</Text>
        {/* The same words would be stopped again: the coach writes to the class instead. */}
        {whyUnsent ? <Text style={s.body}>Tell families in your own words with an announcement.</Text> : <Button title="Send notice to families" disabled={busy || loading} onPress={() => { void retryNotices(); }} />}</View>}
      {loading && <ActivityIndicator accessibilityLabel="Loading classes" />}
      {deviceDraft && <View style={s.card}><Text style={s.title}>Attendance draft on this device</Text><Text style={s.body}>Reconnect to verify the class and resume your unsent work. Nothing is sent automatically.</Text><Button title="Resume attendance draft" disabled={busy || loading} onPress={() => { void resumeDraft(); }} /><Button title="Discard saved attendance draft" disabled={busy} onPress={() => setDiscardStored(true)} /></View>}
      <Text accessibilityRole="header" style={s.section}>{dayLabel(selectedDate)}</Text>
      {!!nationalHoliday(selectedDate) && <Text style={s.body}>{holidayHint(nationalHoliday(selectedDate)!)}</Text>}
      {context && !loading && !context.sessions.length && <Text style={s.body}>No classes scheduled for {selectedDate}.</Text>}
      {context?.sessions.map(session => <View style={s.card} key={session.id}>
        <View style={s.item}><View style={s.avatar}><Text style={s.avatarText}>{batchName(session.batch_id).slice(0, 1).toUpperCase()}</Text></View>
          <View style={s.itemBody}><Text style={s.itemTitle}>{batchName(session.batch_id)}</Text><Text style={s.itemSub}>{classSubtitle(session, academy.timezone, eligibleStudents(context, session, academy.timezone).length)}</Text></View>
          <View style={[s.chip, s[`chip_${classChip(session).tone}` as 'chip_plain']]}><Text style={s.chipText}>{classChip(session).label}</Text></View></View>
        {(() => { const line = instructorLine(instructorFor(session, context.batches.find(b => b.id === session.batch_id))); return line ? <Text style={s.body}>{line}</Text> : null; })()}
        {session.status === 'cancelled' && !!session.cancel_reason && <Text style={s.body}>Cancelled: {session.cancel_reason}</Text>}
        {noticeHeld(session, cancelledHere, sentHere) && <><Text style={s.body}>{NOT_TOLD}</Text>{wordsStop.has(session.id) ? <Text style={s.body}>The same words would be stopped again. Restore this class, then cancel it again with other words.</Text> : <Button title={sendNoticeLabel(eligibleStudents(context, session, academy.timezone).length)} disabled={busy || loading} onPress={() => { void sendCancelNotice(session); }} />}</>}
        {session.status === 'cancelled' && (sentHere.has(session.id) || session.notice_state === 'sent') && <Text style={s.body}>{QUEUED_ONCE}</Text>}
        {(() => { const owed = session.status === 'cancelled' || toldBack.has(session.id) ? null : backOnNotice(restoredHere.has(session.id) ? { ...session, cancel_told: true, notice_state: 'not_sent' } : session, batchNames()[session.batch_id] ?? 'Class', academy.timezone, new Date(), context?.students); return owed && <><Text style={s.body}>{RESTORE_ASK}</Text><Button title={RESTORE_SEND} disabled={busy || loading} onPress={() => { void sendRestoreNotice(session, owed); }} /></>; })()}
        <View style={s.row}>
        <Button title={`Attendance for ${batchName(session.batch_id)} at ${localParts(session.starts_at, academy.timezone).time}`} disabled={busy || loading || session.status === 'cancelled'} onPress={() => { void openAttendance(session); }} />
        <Button title={`Edit class ${batchName(session.batch_id)} at ${localParts(session.starts_at, academy.timezone).time}`} disabled={busy || loading} onPress={() => edit(session)} />
        {canRemindClass(session, new Date()) && <Button title={`Remind families about ${batchName(session.batch_id)} at ${localParts(session.starts_at, academy.timezone).time}`} disabled={busy || loading} onPress={() => { void remind(session); }} />}
        {session.status === 'scheduled' && cancelling?.session.id !== session.id && <Button title={`Cancel class ${batchName(session.batch_id)} at ${localParts(session.starts_at, academy.timezone).time}`} disabled={busy || loading} onPress={() => { setCancelling({ session, reason: '' }); setError(''); setNotice(''); }} />}
        {session.status === 'scheduled' && cancelling?.session.id !== session.id && timeEntry ? timeEntry(session.id) : null}
        </View>
        {cancelling?.session.id === session.id && <View style={s.card}>
          <Text style={s.title}>Cancel this class?</Text>
          <Text style={s.body}>{affectedFamiliesText(eligibleStudents(context, session, academy.timezone).length)}</Text>
          {session.attendance_revision > 0 && <Text style={s.body}>{savedAttendanceWarning}</Text>}
          <Field label="Reason for cancelling (families will see it)" value={cancelling.reason} onChange={v => setCancelling(current => current ? { ...current, reason: v.slice(0, CANCEL_REASON_MAX) } : current)} disabled={busy} />
          <Button title={busy ? 'Cancelling…' : 'Confirm cancel class'} disabled={busy} onPress={() => { void confirmCancel(); }} />
          <Button title="Keep class" disabled={busy} onPress={() => { setCancelling(null); setError(''); }} />
        </View>}
        {canRestore(session) && <Button title={`Restore class ${batchName(session.batch_id)} at ${localParts(session.starts_at, academy.timezone).time}`} disabled={busy || loading} onPress={() => { void restoreClass(session); }} />}
      </View>)}
      {overview && context && missingAttendance(overview, new Date().toISOString(), academy.timezone).length > 0 && <>
        <Text style={s.section}>Missing attendance</Text>
        <View style={s.list}>{missingAttendance(overview, new Date().toISOString(), academy.timezone).slice(0, 10).map(row => { const day = dayLabel(localParts(row.starts_at, academy.timezone).date); const name = batchName(row.batch_id); return <Pressable key={row.id} accessibilityRole="button" accessibilityLabel={`Open attendance for ${name} on ${day}`} disabled={busy || loading} onPress={() => { void openAttendance(row); }} style={s.item}>
          <View style={s.avatar}><Text style={s.avatarText}>{name.slice(0, 1).toUpperCase()}</Text></View><View style={s.itemBody}><Text style={s.itemTitle}>{name}</Text><Text style={s.itemSub}>{day}</Text></View><View style={[s.chip, s.chip_warn]}><Text style={[s.chipText, s.chipText_warn]}>Not marked</Text></View></Pressable>; })}</View>
        {missingAttendance(overview, new Date().toISOString(), academy.timezone).length > 10 && <Text style={s.body}>+{missingAttendance(overview, new Date().toISOString(), academy.timezone).length - 10} more</Text>}
      </>}
      <View style={s.row}>
        {((ownerTools ? [['Add a class', () => edit()], ['Repeating schedule', () => setPanel(v => v === 'repeat' ? null : 'repeat')], ['Holidays', () => setPanel(v => v === 'holidays' ? null : 'holidays')]] : []) as [string, () => void][]).concat([['Jump to a date', () => setPanel(v => v === 'jump' ? null : 'jump')]]).map(([label, action]) =>
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !context || loading || busy, expanded: label === 'Repeating schedule' ? panel === 'repeat' : label === 'Holidays' ? panel === 'holidays' : label === 'Jump to a date' ? panel === 'jump' : undefined }} disabled={!context || loading || busy} onPress={action} style={[s.bottomChip, label === 'Add a class' && s.bottomChipOn]}><Text style={[s.bottomChipText, label === 'Add a class' && s.bottomChipTextOn]}>{label}</Text></Pressable>)}
      </View>
      {panel === 'jump' && <View style={s.card}><Field label="Class date (YYYY-MM-DD)" value={date} onChange={setDate} disabled={loading || busy} />
        <Button title="Show date" disabled={loading || busy} onPress={() => {
          try { classValues({ id: '', batch: 'date-check', startDate: date, startTime: '12:00', endDate: date, endTime: '13:00', room: '', status: 'scheduled' }, academy.timezone); setSelectedDate(date); if (date === selectedDate) void reload(); }
          catch (failure) { setError(failure instanceof Error ? failure.message : 'Check the date.'); }
        }} /></View>}
      {panel === 'holidays' && <View style={s.card}>
        {/* QA-PC-009 (PROVISIONAL): two separate jobs with clear titles; only the first one cancels classes or tells families. */}
        <Text accessibilityRole="header" style={s.title}>Cancel classes on {dayLabel(selectedDate)}</Text>
        <Text style={s.body}>Marking this day as a holiday cancels the scheduled classes on this day and tells their families.</Text>
        <Field label={`Note to families (optional, up to ${NOTE_LIMIT} characters)`} value={familyNote} onChange={v => setFamilyNote(v.slice(0, NOTE_LIMIT))} disabled={loading || busy} />
        <Button title="Mark this day as a holiday" disabled={!context || loading || busy} onPress={() => setHolidayAsk(true)} />
        <View style={s.holidaySplit} />
        <Text accessibilityRole="header" style={s.title}>Plan days off ahead</Text>
        <Text style={s.body}>Save dates you are off. Repeating classes skip them. Nothing is cancelled and no family is told.</Text>
        <HolidaysCard academy={academy.id} />
      </View>}
      {panel === 'repeat' && context && <View style={s.card}>
        <SelectField label="Batch for the repeating schedule" value={repeatBatch} disabled={busy} options={[{ value: '', label: 'Choose a batch' }, ...context.batches.filter(b => !b.archived_at).map(b => ({ value: b.id, label: b.name }))]} onChange={setRepeatBatch} />
        {!!repeatBatch && (() => { const b = context.batches.find(x => x.id === repeatBatch); return b ? <RepeatClassesCard key={`repeat-${b.id}`} academy={academy.id} timezone={academy.timezone} batch={b.id} batchName={b.name} room={b.room ?? ''} onCreated={() => { void reload(); }} /> : null; })()}
      </View>}
    </>}
    <ConfirmDialog visible={holidayAsk} title="Mark this day as a holiday?" message={holidayMessage(holidayTargets(context?.sessions ?? []).length)} confirmLabel="Cancel classes" cancelLabel="Keep classes" onConfirm={() => { setHolidayAsk(false); const targets = holidayTargets(context?.sessions ?? []); if (targets.length) void setStatus(targets, 'cancelled', `Holiday set: ${targets.length} ${targets.length === 1 ? 'class' : 'classes'} cancelled.`, true); else setNotice(holidayMessage(0)); }} onCancel={() => setHolidayAsk(false)} />
    <ConfirmDialog visible={discard} title="Leave your unsaved edits?" message="Edits that could not be saved on this device will be lost. Previously saved device drafts are retained." confirmLabel="Leave this form" cancelLabel="Keep editing" onCancel={() => setDiscard(false)} onConfirm={() => { close(); void reload(); }} />
    <ConfirmDialog visible={discardStored} title="Discard the device draft?" message="This removes unsent attendance from this device. Attendance already saved to the class is retained." confirmLabel="Discard device draft" cancelLabel="Keep draft" onCancel={() => setDiscardStored(false)} onConfirm={() => { void discardDeviceDraft(); }} />
    <ConfirmDialog visible={!!replaceWith} title="Another class has an unsent draft" message="Keep that draft and resume it from the class list, or discard it before opening this class." confirmLabel="Discard old draft and continue" cancelLabel="Keep old draft" onCancel={() => setReplaceWith(null)} onConfirm={() => {
      const next = replaceWith; setReplaceWith(null);
      if (next) void openAttendance({ id: next }, true);
    }} />
    <ConfirmDialog visible={!!conflict} title="The saved class or attendance changed" message="Keep the server records, or review the device draft against the latest class. Nothing is overwritten until you explicitly save." confirmLabel="Review device draft" cancelLabel="Use server records" onCancel={() => {
      setConflict(null); setNotice('Showing the server records. The old device draft is retained until you discard it or save a replacement.');
    }} onConfirm={() => { if (active && conflict) { const marks = visibleMarks(active.session, conflict.marks); setConflict(null); void changeMarks(marks); } }} />
  </View>;
}
const s = StyleSheet.create({
  holidaySplit: { height: 1, backgroundColor: c.border, marginVertical: 12 },
  root:{gap:16},strip:{gap:6,paddingVertical:4},dayChip:{paddingHorizontal:11,paddingVertical:9,minHeight:44,borderRadius:11,borderWidth:1,borderColor:c.outline,backgroundColor:c.raised,justifyContent:'center'},dayChipOn:{backgroundColor:c.white,borderColor:c.white},dayChipText:{fontSize:11.5,fontWeight:'800',color:c.text},dayChipTextOn:{color:c.black},
  section:{color:c.text,fontSize:18,fontWeight:'700',letterSpacing:-0.4},list:{gap:8},item:{flexDirection:'row',alignItems:'center',gap:11,minHeight:44},itemBody:{flex:1,minWidth:0,gap:2},itemTitle:{color:c.text,fontSize:14,fontWeight:'700'},itemSub:{color:c.muted,fontSize:12,lineHeight:17},
  avatar:{width:34,height:34,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:c.blue},avatarText:{color:'#102030',fontWeight:'800',fontSize:14},
  chip:{borderRadius:99,paddingHorizontal:9,paddingVertical:3,backgroundColor:c.raised},chip_plain:{backgroundColor:c.raised},chip_good:{backgroundColor:c.mint},chip_bad:{backgroundColor:c.rose},chip_warn:{backgroundColor:c.sun},chipText:{fontSize:11,fontWeight:'700',color:c.text},chipText_warn:{color:c.black},
  bottomChip:{paddingHorizontal:14,paddingVertical:9,minHeight:44,borderRadius:99,borderWidth:1,borderColor:c.outline,backgroundColor:c.raised,justifyContent:'center'},bottomChipOn:{backgroundColor:c.white,borderColor:c.white},bottomChipText:{fontSize:12.5,fontWeight:'800',color:c.text},bottomChipTextOn:{color:c.black},kicker:{color:c.sky,fontSize:10,fontWeight:'800',letterSpacing:1.5},
  heading:{color:c.text,fontSize:30,lineHeight:31.5,letterSpacing:-1.2,fontWeight:'700'},title:{color:c.text,fontSize:15.5,fontWeight:'700',letterSpacing:-0.2},
  body:{color:c.muted,fontSize:13,lineHeight:20},label:{color:c.muted,fontSize:12,fontWeight:prototypeWeight(750)},
  card:{padding:14,borderRadius:18,backgroundColor:c.surface,borderColor:c.border,borderWidth:1,gap:14},
  field:{gap:7},input:{paddingHorizontal:11,paddingVertical:10,minHeight:44,borderWidth:1,borderColor:c.border,borderRadius:12,color:c.text,fontSize:13,backgroundColor:c.raised},
  button:{paddingVertical:13,paddingHorizontal:16,minHeight:44,borderRadius:14,backgroundColor:c.white,alignItems:'center'},buttonText:{color:c.black,fontSize:13.5,fontWeight:'800'},
  disabled:{opacity:0.5},row:{flexDirection:'row',flexWrap:'wrap',gap:6},choice:{paddingHorizontal:11,paddingVertical:9,minHeight:44,borderRadius:11,borderWidth:1,borderColor:c.outline,backgroundColor:c.raised,justifyContent:'center'},
  choiceText:{fontSize:11.5,fontWeight:'800',color:c.text},attendanceText:{fontSize:12,fontWeight:prototypeWeight(850),color:c.text},selected:{backgroundColor:c.white,borderColor:c.white},selectedText:{color:c.black},attendancePresent:{backgroundColor:c.mint,borderColor:c.mint},attendanceLate:{backgroundColor:c.sun,borderColor:c.sun},attendanceExcused:{backgroundColor:c.sky,borderColor:c.sky},attendanceAbsent:{backgroundColor:c.rose,borderColor:c.rose},student:{paddingVertical:12,gap:10,borderTopWidth:1,borderTopColor:c.border},
  notice:{padding:12,color:c.sky,backgroundColor:c.raised,lineHeight:20,fontSize:13,borderRadius:12},error:{padding:12,color:c.rose,backgroundColor:c.raised,lineHeight:20,fontSize:13,borderRadius:12},
});
