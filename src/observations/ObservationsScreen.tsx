import { coachColors as c } from '../ui/coachTheme';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import * as Crypto from 'expo-crypto';
import type { Academy } from '../auth/AuthProvider';
import type { ClassSession } from '../classes/model';
import { localParts } from '../classes/model';
import { ParentModuleReview } from './ParentModuleReview';
import { PhotoControl } from '../photos/PhotoControl';
import { SelectField } from '../ui/SelectField';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useFeedbackMessage } from '../ui/ActionFeedback';
import { observationDrafts } from './localDrafts';
import { CAP_MESSAGE, SKILLS, SNIPPETS, appendSnippet, finalizeNote, readLine, readSkills, setLine, toggleSkill } from './postForm';
import { eligibleRecipients, fromObservation, sameObservation, validateObservation } from './model';
import type { DeviceObservation, Observation, ObservationContext, ObservationDraft, ObservationVersion } from './model';
import { awaitLateDraft, createAndUploadVoiceNote, createTypedVoiceNote, draftForNote, loadPendingDrafts, requestTypedDraft, requestVoiceDraft, type PendingDraft } from '../voice/service';
import { SpeakScreen } from '../voice/SpeakScreen';
import { loadFamilies } from '../roster/familiesService';
import { getObservation, listObservations, loadObservationContext, observationFailure, saveObservation } from './service';
import { FeedbackStudioMount } from './FeedbackStudioMount';

const emptyContext: ObservationContext = { batches: [], students: [], enrolments: [], sessions: [] };
function Chip({ title, label, on = false, disabled = false, action }: { title: string; label?: string; on?: boolean; disabled?: boolean; action: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} aria-pressed={on} disabled={disabled} onPress={action} style={[s.chip, on && s.chipOn, disabled && s.disabled]}><Text style={[s.chipText, on && s.chipTextOn]}>{title}</Text></Pressable>;
}
function Button({ title, action, disabled = false, soft = false }: { title: string; action: () => void; disabled?: boolean; soft?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={action} style={[s.button, soft && s.soft, disabled && s.disabled]}><Text style={[s.buttonText, soft && s.ink]}>{title}</Text></Pressable>;
}

// A single device draft prevents accidental silent replacement. Each save carries
// its own UUID and revision, so a lost response can be retried without duplication.
export function ObservationsScreen({ academy, owner, initialClass, onLaunchHandled, voiceDraft, onVoiceDraftHandled, onDirtyChange, onBusyChange, onViewChange, leaveIntent, onKeepFailed, onOpenProfile, coachName }: {
  /** FB18-E: opens the students and batch profile from the feedback sent screen; coachName fills the parent invitation text. */ onOpenProfile?: () => void; coachName?: string;
  academy: Academy; owner: string; initialClass?: {session:ClassSession;students:string[]}|null; onLaunchHandled?:()=>void;
  /** QA-PC-005: App sets this true only while a signed-in coach navigates to another screen (tab or Back). Session end,
   *  sign-out and academy switch never set it, so they never save a draft to the workspace. Absent means never. */
  leaveIntent?: { readonly current: boolean };
  /** Called (after this screen has gone) when keeping the note as a workspace draft failed. The message carries no child content. */
  onKeepFailed?: (message: string) => void;
  /** QA-DEF-1903: a waiting voice draft chosen in Needs you opens straight on its review. */
  voiceDraft?: PendingDraft | null; onVoiceDraftHandled?: () => void; onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void; onViewChange: () => void;
}) {
  const [context, setContext] = useState(emptyContext);
  const [history, setHistory] = useState<Observation[]>([]);
  const [more, setMore] = useState(false);
  const [ready, setReady] = useState(false);
  const [reviewDraft, setReviewDraft] = useState<PendingDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [parentBusy, setParentBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakBatch, setSpeakBatch] = useState('');   // QA-PC-001: the class being spoken about, switchable on the Speak screen
  const [linkedIds, setLinkedIds] = useState<ReadonlySet<string> | undefined>(undefined);   // family-link status for the Speak delivery pill; unknown stays unknown
  // S-24 N5: offline, say so before any upload is attempted; the recording stays on the phone until Try again.
  const [, setNetTick] = useState(0); const online = (globalThis as { navigator?: { onLine?: boolean } }).navigator?.onLine !== false;
  useEffect(() => {
    const g = globalThis as { addEventListener?: (t: string, f: () => void) => void; removeEventListener?: (t: string, f: () => void) => void; navigator?: { onLine?: boolean } };
    const sync = () => setNetTick(v => v + 1);
    g.addEventListener?.('online', sync); g.addEventListener?.('offline', sync);
    return () => { g.removeEventListener?.('online', sync); g.removeEventListener?.('offline', sync); };
  }, []);
  // The recording is kept after a failed draft so the tutor can retry or delete it (G2 fix 3); the Speak screen owns that flow.
  const makeDraft = async (id: string, typed?: string): Promise<PendingDraft> => {
    let made: { draftId: string };
    try { made = typed === undefined ? await requestVoiceDraft(id) : await requestTypedDraft(id, typed); }
    catch (e) {
      // QA-DEF-2701: the server may have finished the draft after this request gave up. Open it instead of asking to retry.
      // P28 review of #332: when the app gave up on time, keep looking for about 30 s more; a server refusal is checked once.
      const late = e && typeof e === 'object' && (e as { late?: boolean }).late ? await awaitLateDraft(id).catch(() => null) : await draftForNote(id).catch(() => null);
      if (late) return late;
      throw new Error(e instanceof Error && e.message ? e.message : 'The draft could not be made. Your recording is kept. Try again.');
    }
    const found = (await loadPendingDrafts()).find(d => d.draftId === made.draftId);
    if (!found) throw new Error('The draft was made but could not be opened. Open Needs you to review it. Nothing was sent to parents.');
    return found;
  };
  // QA-DEF-1902: Type instead stays in Speak; the typed text is split per child by voice-draft, then the same review opens.
  const typeDraft = (batch: string) => async (text: string): Promise<PendingDraft> => makeDraft((await createTypedVoiceNote(batch)).voiceNoteId, text);
  // The Needs-you review path needs the family-link set too, so its done screen shows the inbox / held pills.
  const reviewing = !!reviewDraft || !!voiceDraft;
  useEffect(() => {
    if (!speaking && !reviewing) return;
    let live = true;
    void loadFamilies(academy.id).then(rows => { if (live) setLinkedIds(new Set(rows.filter(r => r.status === 'connected').map(r => r.student_id))); }).catch(() => { if (live) setLinkedIds(undefined); });
    return () => { live = false; };
  }, [speaking, reviewing, academy.id]);
  const [, publish] = useFeedbackMessage('error', 'Observation needs attention');
  const [draft, setDraft] = useState<ObservationDraft | null>(null);
  const [versions, setVersions] = useState<ObservationVersion[]>([]);
  const [stored, setStored] = useState<DeviceObservation | null>(null);
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [localState, setLocalState] = useState('');
  const [pending, setPending] = useState<'widen' | 'discard' | null>(null);
  const [conflict, setConflict] = useState<ObservationDraft | null>(null);
  const mounted = useRef(true);
  const voiceHandled = useRef(onVoiceDraftHandled); voiceHandled.current = onVoiceDraftHandled;
  const writer = useRef(observationDrafts.token());
  const current = useRef<DeviceObservation | null>(null);
  const persisted = useRef('');
  const [dirty, setDirty] = useState(false);
  const request = useRef(false);
  // QA-PC-005: true while the open note has edits not yet saved to the workspace; leaving then keeps it as a draft.
  const unsaved = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function snapshot(value: ObservationDraft): DeviceObservation {
    return { version: 1, owner, academy: academy.id, savedAt: new Date().toISOString(), draft: value };
  }
  function edit(value: ObservationDraft) {
    publish(''); // Clear a previous outcome without dismissing the typing keyboard.
    const next = snapshot(value);
    current.current = next; unsaved.current = true; setDraft(value); setDirty(true); setLocalState('Saving draft on this device…');
  }
  async function persist(value: DeviceObservation) {
    let result: 'saved' | 'superseded';
    try { result = await observationDrafts.save(value, writer.current); }
    catch {
      if (mounted.current && current.current === value) setLocalState('Device save failed. Keep this screen open and retry saving.');
      throw { code: 'DEVICE_DRAFT_FAILURE' };
    }
    if (mounted.current && result === 'saved') {
      setStored(value); persisted.current = JSON.stringify(value);
      if (current.current === value) { setDirty(false); setLocalState('Draft saved on this device. Not yet saved to your workspace.'); }
    }
  }
  async function refresh(append = false) {
    const [nextContext, page] = await Promise.all([loadObservationContext(academy.id), listObservations(academy.id, append ? history.at(-1) : undefined)]);
    if (!mounted.current) return;
    setContext(nextContext); setHistory(previous => append ? [...previous, ...page.observations.filter(row => !previous.some(old => old.id === row.id))] : page.observations);
    setMore(page.more); setReady(true);
  }
  useEffect(() => {
    mounted.current = true;
    setBusy(true);
    void (async () => {
      try {
        const saved = await observationDrafts.read();
        if (!mounted.current) return;
        if (saved && (saved.owner !== owner || saved.academy !== academy.id)) {
          // A draft from a different identity is never displayed or resumed.
          setStored(null); // never displayed or resumed; sign-in parks it for its coach, so it is not deleted here
        } else setStored(saved);
      } catch { if (mounted.current) { setStorageBlocked(true); publish('Your saved device draft could not be read. Retry or explicitly discard it before starting another note.'); } }
      try { await refresh(); }
      catch (error) { if (mounted.current) { publish(observationFailure(error, 'Observations could not load. Check your connection and retry.')); voiceHandled.current?.(); } }
      finally { if (mounted.current) setBusy(false); }
    })();
    return () => { mounted.current = false; if (leaveIntent?.current === true) keepAsDraft(academy.id); onDirtyChange(false); onBusyChange(false); };
  }, [academy.id, owner]);
  useEffect(()=>{
    if(!ready||busy||!initialClass)return;
    onLaunchHandled?.();
    if(stored||storageBlocked||draft){publish('Resume or remove your existing device feedback draft first. Your class attendance is saved; no draft was replaced.');return;}
    const next=context.sessions.some(value=>value.id===initialClass.session.id)?context:{...context,sessions:[initialClass.session,...context.sessions]};
    setContext(next);
    const eligible=new Set(eligibleRecipients(next,initialClass.session.batch_id,initialClass.session.id,academy.timezone).map(student=>student.id));
    open({id:Crypto.randomUUID(),batch:initialClass.session.batch_id,session:initialClass.session.id,audience:'batch',recipients:initialClass.students.filter(id=>eligible.has(id)),note:'',revision:0,status:'draft'});
  },[ready,busy,initialClass,stored,storageBlocked]);
  // V3 Post: the form is open straight away. A device draft or storage fault still asks first.
  useEffect(() => { if (ready && !busy && !draft && !stored && !storageBlocked && !conflict && !initialClass) create(); }, [ready, busy, draft, stored, storageBlocked, conflict, initialClass]);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => { onBusyChange(busy || photoBusy || parentBusy); }, [busy, photoBusy, parentBusy, onBusyChange]);
  useEffect(() => {
    if (busy || !dirty || !current.current) return;
    const value = current.current;
    timer.current = setTimeout(() => { void persist(value).catch(() => {
      if (mounted.current && current.current === value) setLocalState('Device save failed. Keep this screen open and retry saving.');
    }); }, 600);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [draft, dirty, busy]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      const value = current.current;
      if (state !== 'active' && value && JSON.stringify(value) !== persisted.current) void persist(value).catch(() => {
        if (mounted.current) setLocalState('Device save failed. Keep this screen open and retry saving.');
      });
    });
    return () => subscription.remove();
  }, []);

  async function run(operation: () => Promise<void>) {
    if (request.current) return;
    if (timer.current) clearTimeout(timer.current);
    request.current = true; setBusy(true); publish('');
    try { await operation(); }
    catch (error) { if (mounted.current) publish(observationFailure(error, 'The action could not be confirmed. Your device draft is retained. Check your connection and retry.')); }
    finally { request.current = false; if (mounted.current) setBusy(false); }
  }
  // QA-PC-005 (founder decision A, 7 Dec 2026): there is one Save. A written note the coach leaves without saving is kept in the
  // workspace as a DRAFT (never recorded, never shared), so Needs you still lists the child. Only the copy already saved on this
  // device is kept: edits the coach chose to discard on leaving are not. It runs only on in-app navigation (leaveIntent), never on
  // session end, sign-out or academy switch (P115 fix for SS-05/06/08). The device copy is never removed here: it stays locked to
  // this coach (parked at sign-in by another coach) and Resume verifies it against the workspace. A failure is reported without child content.
  function keepAsDraft(academyId: string) {
    const latest = current.current;
    if (!unsaved.current || request.current || !latest || latest.draft.status !== 'draft') return;
    let value: DeviceObservation | null = null;
    try { value = persisted.current ? JSON.parse(persisted.current) as DeviceObservation : null; } catch { value = null; }
    if (!value || value.draft.id !== latest.draft.id || value.draft.status !== 'draft' || !value.draft.note.trim() || validateObservation(value.draft, false)) return;
    unsaved.current = false;
    const kept = { ...value.draft, note: finalizeNote(value.draft.note), status: 'draft' as const };
    void saveObservation(academyId, kept, 'draft').catch(() => {
      onKeepFailed?.('Your feedback note could not be saved to your workspace. It is still on this device: open Post update and resume it.');
    });
  }
  function open(value: ObservationDraft, recent: ObservationVersion[] = []) {
    unsaved.current = false; setDraft(value); current.current = null; setDirty(false); setLocalState(''); setVersions(recent); setConflict(null); onViewChange();
  }
  function create() {
    if (stored || storageBlocked) { publish('Resume or explicitly discard the saved device draft before starting another observation.'); return; }
    open({ id: Crypto.randomUUID(), batch: '', session: '', audience: 'batch', recipients: [], note: '', revision: 0, status: 'draft' });
  }
  async function resume() {
    if (!stored) return;
    const result = await getObservation(academy.id, stored.draft.id);
    if (!mounted.current) return;
    if (result.observation) {
      const remote = fromObservation(result.observation, result.recipients);
      if (sameObservation(remote, stored.draft)) {
        await observationDrafts.clear(stored); setStored(null); open(remote, result.versions);
        publish(`This observation is already ${remote.status === 'recorded' ? 'recorded' : 'saved as a draft'} in your workspace.`, { kind: 'success', title: 'Workspace verified' }); return;
      }
      if (remote.revision !== stored.draft.revision) { setConflict(remote); return; }
    } else if (stored.draft.revision > 0) {
      publish('The saved observation was not found in your workspace. Your device draft is retained. Retry or copy it into a new draft.');
      setConflict({ ...stored.draft, note: '[Observation not found on server]' }); return;
    }
    const value = stored;
    // Requested 'recorded' in a device snapshot is not proof the server accepted
    // it. Restore editable draft scope unless the server actually recorded it.
    const restored = { ...value.draft, status: result.observation?.status ?? 'draft' as const };
    open(restored, result.versions); current.current = snapshot(restored); persisted.current = JSON.stringify(value);
    setLocalState('Restored from this device. Not yet saved to your workspace.');
  }
  function changeScope(batch: string, session: string, audience = draft!.audience) {
    if (!draft || draft.status === 'recorded') return;
    const eligible = eligibleRecipients(context, batch, session, academy.timezone);
    edit({ ...draft, batch, session, audience, recipients: audience === 'batch' ? eligible.map(student => student.id) : [] });
  }
  // Chips and the two line fields refuse to grow the note past the cap; say so instead of doing nothing.
  function applyNote(next: string, expectChange = true) {
    if (!draft) return;
    if (next === draft.note && expectChange) { publish(CAP_MESSAGE); return; }
    edit({ ...draft, note: next });
  }
  function setField(label: string, value: string) {
    if (!draft) return;
    applyNote(setLine(draft.note, label, value), readLine(draft.note, label) !== value.replace(/\s*\n\s*/g, ' ').replace(/^\s+/, ''));
  }
  async function save(record: boolean) {
    if (!draft) return;
    const invalid = validateObservation(draft, record);
    if (invalid) { publish(invalid); return; }
    // Persist the exact requested status before the network call. If the response
    // is lost, resume compares it with the server rather than recording twice.
    const value = snapshot({ ...draft, note: finalizeNote(draft.note), status: record || draft.status === 'recorded' ? 'recorded' : 'draft' });
    current.current = value;
    await persist(value);
    const result = await saveObservation(academy.id, value.draft, value.draft.status);
    if (!mounted.current) return;
    open(fromObservation(result, value.draft.recipients));
    let cleanupFailed = false;
    try { await observationDrafts.clear(value); setStored(null); }
    catch { cleanupFailed = true; }
    publish(`${result.status === 'recorded' ? 'Observation recorded' : 'Draft saved'} in your workspace. No parent message was sent.${cleanupFailed ? ' The device copy could not be removed; resume it later to verify the saved version.' : ''}`, { kind: 'success', title: result.status === 'recorded' ? 'Recorded' : 'Draft saved' });
    // A refresh failure must never turn a confirmed write into a failed-save claim.
    try { await refresh(); const detail = await getObservation(academy.id, result.id); if (mounted.current) setVersions(detail.versions); }
    catch { if (mounted.current) setLocalState('Saved to workspace. History could not refresh; retry Refresh observations.'); }
  }
  async function discard() {
    // Unconditional clear invalidates delayed writers, including a pending debounce.
    await observationDrafts.clear(); writer.current = observationDrafts.token();
    if (!mounted.current) return;
    current.current = null; setStored(null); setStorageBlocked(false); setDraft(null); setDirty(false); setConflict(null); setLocalState('');
    publish('Device draft removed. Workspace observations are unchanged.', { kind: 'info', title: 'Device draft removed' });
  }
  const eligible = draft ? eligibleRecipients(context, draft.batch, draft.session, academy.timezone) : [];
  const names = (ids: string[]) => ids.map(id => context.students.find(student => student.id === id)?.name ?? 'Student no longer available').join(', ');
  const disabled = busy || photoBusy || parentBusy || storageBlocked;

  useEffect(() => { if (ready && voiceDraft) { setReviewDraft(voiceDraft); onVoiceDraftHandled?.(); } }, [ready, voiceDraft]);
  // P28 review of #332: a voice launch never outlives this screen. Leaving (or a failed load, above) clears it, so Post never opens a stale draft later.
  useEffect(() => () => { voiceHandled.current?.(); }, []);
  const openProfile = () => { setReviewDraft(null); setSpeaking(false); if (onOpenProfile) onOpenProfile(); else onViewChange(); };
  if (reviewDraft) {
    const kids = eligibleRecipients(context, reviewDraft.batchId, '', academy.timezone).map(st => ({ id: st.id, name: st.name }));
    return <View style={s.stack}><SpeakScreen key={`voice-review:${reviewDraft.draftId}`} batchName={context.batches.find(b => b.id === reviewDraft.batchId)?.name ?? 'This class'} students={kids} online={online} initialDraft={reviewDraft}
      linkedIds={linkedIds} academyName={academy.name} coachName={coachName} onUpdateProfile={openProfile} upload={audio => createAndUploadVoiceNote(reviewDraft.batchId, audio)} makeDraft={makeDraft} typeDraft={typeDraft(reviewDraft.batchId)} onClose={() => { setReviewDraft(null); onViewChange(); }} /></View>;
  }
  // V2 G2d: Speak is its own v4 screen (header, start, review, done), not a block under the form. "Type instead" and "Back" return to the form.
  // QA-PC-001 (PROVISIONAL, v4 V.speak bsel): no batch has to be chosen on the form first. Speak opens on the form's batch, else the first
  // active class, and chips on the Speak screen switch it. The typed form keeps its own batch.
  const activeBatches = context.batches.filter(b => !b.archived_at).map(b => ({ id: b.id, name: b.name }));
  const spoken = speaking && draft ? (activeBatches.find(b => b.id === speakBatch) ?? activeBatches[0]) : undefined;
  if (spoken && draft) {
    const session = spoken.id === draft.batch ? draft.session : '';
    const kids = eligibleRecipients(context, spoken.id, session, academy.timezone).map(st => ({ id: st.id, name: st.name }));
    return <View style={s.stack}><SpeakScreen key={`voice:${draft.id}:${spoken.id}`} batchName={spoken.name} students={kids} online={online} linkedIds={linkedIds} academyName={academy.name} coachName={coachName} onUpdateProfile={openProfile}
      batches={activeBatches} batchId={spoken.id} onBatch={setSpeakBatch}
      upload={audio => createAndUploadVoiceNote(spoken.id, audio)} makeDraft={makeDraft} typeDraft={typeDraft(spoken.id)} onClose={() => { setSpeaking(false); onViewChange(); }} /></View>;
  }
  return <View style={s.stack} pointerEvents={photoBusy?'none':'auto'}>
    <Text accessibilityRole="header" style={s.heading}>Post update</Text>
    <Text style={s.body}>Write feedback, save it for your students, then review and share it to the Parent app. Feedback is never sent by WhatsApp.</Text>
    {/* V2-13: the tab never reads as blank, and a faded button always has a reason next to it. */}
    {!draft && !ready && <Text accessibilityLiveRegion="polite" style={s.body}>Getting your Post screen ready… Refresh turns on when this finishes.</Text>}
    {ready && !activeBatches.length && <Text accessibilityLiveRegion="polite" style={s.body}>You have no active batches yet. Add a batch in Students, then come back here to write feedback for it.</Text>}
    {!draft && <>
      <Button title="Refresh observations" disabled={busy} soft action={() => { void run(async () => { await refresh(); publish('Observations refreshed.', { kind: 'success', title: 'Refreshed' }); }); }} />
      {(stored || storageBlocked) && <View style={s.card}>
        <Text style={s.title}>Observation draft on this device</Text>
        <Text style={s.body}>Resume your unsent work or explicitly remove the device copy.</Text>
        {stored && <Button title="Resume observation draft" disabled={busy || !ready} action={() => { void run(resume); }} />}
        <Button title="Discard device observation draft" soft disabled={busy || parentBusy} action={() => setPending('discard')} />
      </View>}
    </>}
    {conflict && stored && <View style={s.card}>
      <Text style={s.title}>Compare before continuing</Text>
      <Text style={s.body}>The workspace copy was updated elsewhere. Neither copy has been overwritten.</Text>
      <Text style={s.title}>Workspace text</Text><Text selectable style={s.body}>{conflict.note}</Text>
      <Text style={s.title}>Device text</Text><Text selectable style={s.body}>{stored.draft.note}</Text>
      <Button title="Copy device text to a new draft" disabled={busy} action={() => { void run(async () => {
        const copied = { ...stored.draft, id: Crypto.randomUUID(), revision: 0, status: 'draft' as const };
        const value = snapshot(copied); await persist(value); if (mounted.current) { open(copied); current.current = value; setLocalState('Copied to a new device draft. Review students before recording.'); }
      }); }} />
      <Button title="Keep both copies and close comparison" soft action={() => setConflict(null)} />
    </View>}
    {draft && <View style={s.card}>
      <Text style={s.title}>{draft.status === 'recorded' ? 'Edit recorded text' : 'Observation draft'}</Text>
      <Text style={s.body}>{draft.status === 'recorded' ? 'The recorded student list and original recording time stay fixed. Editing does not update copies already shared to Parent until you save and share the new revision.' : 'Choose a batch and review exactly which students this note belongs to.'}</Text>
      {draft.status === 'draft' ? <>
        <SelectField label="Feedback batch" value={draft.batch} disabled={disabled} options={[{value:'',label:'Choose a batch'},...context.batches.filter(batch=>!batch.archived_at||batch.id===draft.batch).map(batch=>({value:batch.id,label:batch.name}))]} onChange={id=>{if(id!==draft.batch)changeScope(id,'');}} />
        <Text style={s.title}>Who is this for?</Text>
        <View style={s.chips}>
          <Chip title="Whole batch" label={`Whole batch${draft.audience === 'batch' ? ' · selected' : ''}`} on={draft.audience === 'batch'} disabled={disabled} action={() => {
            if (draft.audience !== 'batch') { if (draft.note.trim()) setPending('widen'); else changeScope(draft.batch, draft.session, 'batch'); }
          }} />
          <Chip title="One child" label={`One child${draft.audience === 'student' ? ' · selected' : ''}`} on={draft.audience === 'student'} disabled={disabled} action={() => { if (draft.audience !== 'student') changeScope(draft.batch, draft.session, 'student'); }} />
        </View>
        {!context.batches.some(batch => !batch.archived_at) && <Text style={s.body}>Create an active batch and enrol students in Students first.</Text>}
        {!!draft.batch && <>
          <SelectField label="Linked class (optional)" value={draft.session} disabled={disabled} options={[{value:'',label:'No linked class'},...context.sessions.filter(value=>value.batch_id===draft.batch&&value.status!=='cancelled').map(value=>{const date=localParts(value.starts_at,academy.timezone);return {value:value.id,label:`${date.date} ${date.time}`};})]} onChange={id=>{if(id!==draft.session)changeScope(draft.batch,id);}} />
          {draft.audience === 'student' ? <>
            <Text style={s.title}>Which child?</Text>
            <View style={s.chips}>{eligible.map(student => <Chip key={student.id} title={student.name} on={draft.recipients[0] === student.id} disabled={disabled} action={() => edit({ ...draft, recipients: [student.id] })} />)}</View>
          </> : <>
            <Text style={s.title}>Students for this feedback</Text>
            {eligible.map(student => <Button key={student.id} title={`${student.name}${draft.recipients.includes(student.id) ? ' · selected' : ''}`} soft disabled={disabled} action={() => edit({ ...draft, recipients: draft.recipients.includes(student.id) ? draft.recipients.filter(id => id !== student.id) : [...draft.recipients, student.id] })} />)}
          </>}
          {!eligible.length && <Text style={s.body}>No eligible students. Check batch enrolments and the class date.</Text>}
        </>}
      </> : <Text style={s.body}>Batch: {context.batches.find(batch => batch.id === draft.batch)?.name ?? 'Unavailable'}</Text>}
      {draft.status === 'draft' && <>
        <Button title="Speak feedback" soft disabled={disabled || !activeBatches.length} action={() => { setSpeakBatch(draft.batch); setSpeaking(true); }} />
      </>}
      <Text style={s.title}>Selected students: {draft.recipients.length}</Text><Text style={s.body}>{names(draft.recipients) || 'None selected'}</Text>
      {draft.status === 'draft' && <>
        <Text style={s.title}>Reusable snippets</Text>
        <View style={s.chips}>{Object.keys(SNIPPETS).map(key => <Chip key={key} title={key} label={key === 'Try at home' ? 'Try at home snippet' : key} disabled={disabled} action={() => applyNote(appendSnippet(draft.note, key))} />)}</View>
      </>}
      <Text style={s.title}>What happened today?</Text>
      <TextInput accessibilityLabel="Observation text" placeholder="e.g. We made pinch pots …" placeholderTextColor={c.muted} multiline maxLength={10000} editable={!disabled} value={draft.note} onChangeText={note => edit({ ...draft, note })} style={s.input} />
      <Text style={s.body}>{draft.note.length}/10,000 characters</Text>
      <Text style={s.title}>Skills worked on (you choose; none are generated)</Text>
      <View style={s.chips}>{SKILLS.map(skill => <Chip key={skill} title={skill} on={readSkills(draft.note).includes(skill)} disabled={disabled} action={() => applyNote(toggleSkill(draft.note, skill))} />)}</View>
      <Text style={s.title}>Milestone (optional)</Text>
      <TextInput accessibilityLabel="Milestone (optional)" editable={!disabled} value={readLine(draft.note, 'Milestone')} onChangeText={value => setField('Milestone', value)} style={s.line} />
      <Text style={s.title}>Try at home (optional)</Text>
      <TextInput accessibilityLabel="Try at home (optional)" editable={!disabled} value={readLine(draft.note, 'Try at home')} onChangeText={value => setField('Try at home', value)} style={s.line} />
      <Text style={s.body}>Nothing reaches a parent until you review the audience and publish. Review the exact students above, then save and use Review and share.</Text>
      <PhotoControl key={`photo:${draft.id}`} academy={academy.id} kind="observation" id={draft.id} exists={draft.revision>0} disabled={busy||storageBlocked} locked={true} onWorking={setPhotoBusy}
        beforeUpload={async()=>{const invalid=validateObservation(draft,false);if(invalid){publish(invalid);throw new Error('Choose a batch first');}if(request.current)throw new Error('Save in progress');request.current=true;try{await save(false);}finally{request.current=false;}}} />
      <Text style={s.body}>For new class photos and videos, record guardian permission and capture/upload from the class attendance screen. Link that class here to review media for the Parent module. Older attached photos remain private and unchanged.</Text>
      {!!localState && <Text style={s.body}>{localState}</Text>}
      {draft.status === 'recorded' && (dirty || draft.note !== versions[0]?.note) && <Text style={s.body}>Save your edits above before opening Review and share.</Text>}
      {dirty && localState.startsWith('Device save failed') && <Button title="Retry device save" soft disabled={busy} action={() => { const value = current.current; if (value) void run(() => persist(value)); }} />}
      {draft.status === 'draft' && <Text style={s.body}>Saving fixes the class and selected students for this note. Review and share with parents after saving. If you leave without saving, your note is kept as a draft.</Text>}
      <Button title="Save" disabled={disabled} action={() => {
        void run(() => save(true));
      }} />
      {draft.status === 'recorded' && <ParentModuleReview key={`parent:${draft.id}`} academy={academy.id} observation={draft.id} revision={draft.revision} disabled={busy || photoBusy || storageBlocked || dirty || draft.note !== versions[0]?.note} onWorking={setParentBusy} />}
      <Button title="Start a new update" soft disabled={busy || parentBusy} action={() => { void run(async () => {
        if (current.current) await persist(current.current); setDraft(null); setVersions([]); onViewChange();
      }); }} />
      {(stored || dirty) && <Button title="Discard device observation draft" soft disabled={busy || parentBusy} action={() => setPending('discard')} />}
      {!!versions.length && <View style={s.stack} pointerEvents={photoBusy?'none':'auto'}><Text style={s.title}>Recent saved versions (up to 5)</Text>{versions.map(version => <View key={version.revision} style={s.version}>
        <Text style={s.body}>Revision {version.revision} · {version.status} · {localParts(version.saved_at, academy.timezone).date}</Text><Text selectable style={s.body}>{version.note || 'No text'}</Text>
      </View>)}</View>}
    </View>}
    {ready && <FeedbackStudioMount academy={academy} context={context} onSaved={() => { void refresh().catch(() => {}); }} />}
    {ready && <>
      <Text style={s.title}>Workspace history</Text>
      {ready && !history.some(row => row.status !== 'draft' || row.author_id === owner) && <Text style={s.body}>No observations saved yet.</Text>}
      {history.filter(row => row.status !== 'draft' || row.author_id === owner).map(row => <View key={row.id} style={s.card}>
        <Text style={s.title}>{context.batches.find(batch => batch.id === row.batch_id)?.name ?? 'Batch'} · {row.status}</Text>
        <Text style={s.body}>{localParts(row.created_at, academy.timezone).date} · {row.audience === 'student' ? 'Individual' : 'Batch'} · revision {row.revision}</Text>
        <Text numberOfLines={3} style={s.body}>{row.note || 'No text yet'}</Text>
        <Button title={`Open ${row.status} observation`} soft disabled={disabled || !!stored} action={() => { void run(async () => {
          const detail = await getObservation(academy.id, row.id);
          if (!detail.observation) throw new Error('Observation unavailable');
          if (mounted.current) open(fromObservation(detail.observation, detail.recipients), detail.versions);
        }); }} />
      </View>)}
      {more && <Button title="Load older observations" soft disabled={busy} action={() => { void run(() => refresh(true)); }} />}
    </>}
    <ConfirmDialog visible={pending !== null} title={pending === 'widen' ? 'Change to a batch observation?' : 'Remove this device draft?'}
      message={pending === 'widen' ? 'This replaces the individual student selection with eligible students in the chosen batch. Review every selected student before recording.' : 'The unsent device copy will be removed. Workspace observations and their history are kept.'}
      confirmLabel={pending === 'widen' ? 'Change and review students' : 'Remove device draft'} cancelLabel="Keep editing" onCancel={() => setPending(null)} onConfirm={() => {
        const action = pending; setPending(null);
        if (action === 'widen' && draft) changeScope(draft.batch, draft.session, 'batch');
        else if (action === 'discard') void run(discard);
      }} />
  </View>;
}
const s = StyleSheet.create({
  stack:{gap:16},heading:{fontSize:30,lineHeight:31.5,letterSpacing:-1.2,fontWeight:'700',color:c.text},title:{fontSize:15.5,fontWeight:'700',letterSpacing:-0.2,color:c.text},body:{color:c.muted,fontSize:13,lineHeight:20},
  card:{backgroundColor:c.surface,borderRadius:18,padding:14,gap:14,borderWidth:1,borderColor:c.border},button:{minHeight:44,paddingVertical:13,paddingHorizontal:16,borderRadius:14,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},soft:{backgroundColor:c.raised},buttonText:{fontSize:13.5,color:c.black,fontWeight:'800'},ink:{color:c.text},disabled:{opacity:0.5},
  chips:{flexDirection:'row',flexWrap:'wrap',gap:6},chip:{paddingHorizontal:11,paddingVertical:9,minHeight:44,borderRadius:11,borderWidth:1,borderColor:c.outline,backgroundColor:c.raised,justifyContent:'center'},chipOn:{backgroundColor:c.white,borderColor:c.white},chipText:{fontSize:11.5,fontWeight:'800',color:c.text},chipTextOn:{color:c.black},line:{minHeight:44,borderWidth:1,borderColor:c.border,borderRadius:12,paddingHorizontal:11,color:c.text,backgroundColor:c.raised,fontSize:13.5},
  input:{minHeight:160,borderWidth:1,borderColor:c.border,borderRadius:14,padding:11,color:c.text,backgroundColor:c.raised,textAlignVertical:'top',fontSize:13.5},version:{borderTopWidth:1,borderTopColor:c.border,paddingTop:12,gap:6},
});
