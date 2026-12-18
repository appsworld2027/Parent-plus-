import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { Recorder } from './Recorder';
import { DraftFailed } from './DraftFailed';
import { ReviewDraft } from './ReviewDraft';
import { draftForNote, type PendingDraft, type RecordedAudio, type ReviewClient } from './service';

// V2 G2d: the dedicated v4 Speak screen (prototype V.speak): start, review, done, failed, offline, discarded.
// The rules stay in ReviewDraft and service.ts; this component is the screen around them. Fictional-data tests: tests/component/SpeakScreen.v4.test.tsx.
// Loaded only when the coach taps Connect: keeps the invitation card (and its sign-in code) out of the recorder's startup.
const ParentLinkCard = React.lazy(() => import('../roster/ParentLinkCard').then(m => ({ default: m.ParentLinkCard })));
type Step = 'start' | 'type' | 'making' | 'fail' | 'review' | 'done' | 'discarded';
export function SpeakScreen({ batchName, students, upload, makeDraft, typeDraft, online, onClose, client, linkedIds, initialCapped = false, initialDraft, batches, batchId, onBatch, findDraft = draftForNote, onUpdateProfile, coachName, academyName }: {
  batchName: string; students: { id: string; name: string }[];
  /** QA-PC-001 (v4 V.speak bsel): with more than one class, chips on the start step switch the class without leaving the recorder. */
  batches?: { id: string; name: string }[]; batchId?: string; onBatch?: (id: string) => void;
  /** QA-PC-002: the draft the server already made for a note (e.g. after the app gave up waiting), or null. */
  findDraft?: (noteId: string) => Promise<PendingDraft | null>;
  upload: (audio: RecordedAudio) => Promise<{ voiceNoteId: string }>;
  /** Turns a saved recording into the draft to review. Rejects with a message when the draft could not be made (the recording is kept). */
  makeDraft: (noteId: string) => Promise<PendingDraft>;
  /** QA-DEF-1902 (prototype v4 A.vstype): typed text is split per child by the same server step. Without it, Type instead returns to the form. */
  typeDraft?: (text: string) => Promise<PendingDraft>;
  online: boolean; onClose: () => void; client?: ReviewClient;
  /** Children whose family is linked (delivery pill). Undefined when the family list could not be read: no pill, nothing guessed. */
  linkedIds?: ReadonlySet<string>; initialCapped?: boolean;
  /** QA-DEF-1903: open straight on the review of a draft that is already waiting (from Needs you). */
  initialDraft?: PendingDraft | null;
  /** FB18-E: opens the student and batch profile from the sent screen. Without a host handler the coach goes back (onClose). */
  onUpdateProfile?: () => void; coachName?: string; academyName?: string;
}) {
  const [step, setStep] = useState<Step>(initialDraft ? 'review' : 'start');
  const [capped, setCapped] = useState(initialCapped);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<PendingDraft | null>(initialDraft ?? null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);
  const [sent, setSent] = useState<{ studentId: string; name: string }[]>([]);
  const [outcome, setOutcome] = useState('');
  const [connecting, setConnecting] = useState<string | null>(null), [linkBusy, setLinkBusy] = useState(false);
  const [typed, setTyped] = useState(''), [typeError, setTypeError] = useState(''), [typing, setTyping] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const make = (id: string) => {
    setFailed(null); setStep('making');
    void makeDraft(id).then(d => { if (mounted.current) { setDraft(d); setStep('review'); } })
      .catch(e => { if (mounted.current) { setFailed({ id, message: e instanceof Error && e.message ? e.message : 'The draft could not be made. Your recording is kept. Try again.' }); setStep('fail'); } });
  };
  // QA-PC-002 (PROVISIONAL): Try again first opens a draft the server already made for this note. Asking again would fail,
  // because the first run used and deleted the audio. A failed lookup is not fatal: the server is asked again as before.
  const retry = (id: string) => {
    setFailed(null); setStep('making');
    void findDraft(id).catch(() => null).then(found => {
      if (!mounted.current) return;
      if (found) { setDraft(found); setStep('review'); } else make(id);
    });
  };
  const typeInstead = () => { if (typeDraft) { setTypeError(''); setStep('type'); } else onClose(); };
  const makeTyped = () => {
    const text = typed.trim(); if (!typeDraft || !text || typing) return;
    setTyping(true); setTypeError('');
    void typeDraft(text).then(d => { if (mounted.current) { setDraft(d); setStep('review'); } })
      .catch(e => { if (mounted.current) setTypeError(e instanceof Error && e.message ? e.message : 'The draft could not be made. Your text is kept. Try again.'); })
      .finally(() => { if (mounted.current) setTyping(false); });
  };
  const header = <View style={s.head}>
    <Text accessibilityRole="header" style={s.h1}>Speak feedback</Text>
    <Text style={s.body}>{batchName} · {students.length} {students.length === 1 ? 'child' : 'children'}</Text>
  </View>;
  const heldSome = !!linkedIds && sent.some(r => !linkedIds.has(r.studentId));

  if (step === 'discarded') return <View style={s.box}>{header}
    <Text accessibilityRole="alert" style={[s.note, s.ok]}>Discarded. The audio was deleted.</Text>
    <Text style={s.body}>{outcome}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to Post" onPress={onClose} style={s.link}><Text style={s.linkText}>Back</Text></Pressable></View>;
  if (step === 'done') return <View style={s.box}>{header}
    <Text accessibilityRole="alert" style={[s.note, s.ok]}>Approved. The audio was deleted. Nothing went to WhatsApp.</Text>
    <Text style={s.body}>Sent to each child's parent in the app.</Text>
    {sent.map(r => { const held = !!linkedIds && !linkedIds.has(r.studentId); return <View key={r.studentId} style={s.card}><View style={s.row}><View style={s.grow}><Text style={s.cardTitle}>{r.name}</Text><Text style={s.body}>One update, in the app</Text></View>
      {!!linkedIds && !held && <Text style={[s.pill, s.pillOk]}>In their Parent Plus inbox</Text>}</View>
      {held && <Pressable accessibilityRole="button" accessibilityLabel={`Connect with parent to share ${r.name}`} onPress={() => setConnecting(connecting === r.studentId ? null : r.studentId)} style={s.button}><Text style={s.buttonText}>Connect with parent to share</Text></Pressable>}
      {held && connecting === r.studentId && !!draft && <React.Suspense fallback={<Text style={s.body}>Loading…</Text>}><ParentLinkCard academy={draft.academyId} student={r.studentId} name={r.name} disabled={false} onWorking={setLinkBusy} coachName={coachName} academyName={academyName} /></React.Suspense>}</View>; })}
    {heldSome && <Text style={[s.note, s.warn]}>Held updates are delivered when the family connects, for up to 30 days.</Text>}
    {heldSome && <Pressable accessibilityRole="button" accessibilityLabel="Update student and batch profile" disabled={linkBusy} onPress={() => (onUpdateProfile ?? onClose)()} style={s.link}><Text style={s.linkText}>Update student and batch profile</Text></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel="Back to Post" onPress={onClose} style={s.button}><Text style={s.buttonText}>Back</Text></Pressable></View>;
  if (step === 'review' && draft) return <View style={s.box}>{header}
    {capped && <Text style={[s.note, s.warn]}>Reached 180 seconds. We used what was said.</Text>}
    <ReviewDraft key={draft.draftId} draft={draft} students={students} client={client} linkedIds={linkedIds} onSent={list => setSent(list.filter((r, i) => list.findIndex(x => x.studentId === r.studentId) === i))}
      onFinished={r => { setOutcome(r === 'sent' ? '' : 'Recording and draft discarded.'); setStep(r === 'sent' ? 'done' : 'discarded'); }} />
  </View>;
  if (step === 'fail' && failed) return <View style={s.box}>{header}
    <DraftFailed noteId={failed.id} message={failed.message} onRetry={retry} onDiscarded={() => { setOutcome('Recording deleted.'); setStep('discarded'); }} />
    <Pressable accessibilityRole="button" accessibilityLabel="Type instead" onPress={typeInstead} style={s.link}><Text style={s.linkText}>Type instead</Text></Pressable></View>;
  if (step === 'type') return <View style={s.box}>{header}
    <View style={s.card}>
      <Text style={s.cardTitle}>Type instead</Text>
      <Text style={s.body}>Type what you want to say. Nothing is recorded. We split it by child, and nothing reaches a parent until you approve.</Text>
      <TextInput accessibilityLabel="What you want to say" multiline value={typed} editable={!typing} maxLength={5000} onChangeText={v => { setTyped(v); setTypeError(''); }} style={s.input} />
      {!!typeError && <Text accessibilityRole="alert" style={[s.note, s.warn]}>{typeError}</Text>}
      {typing && <Text style={s.body}>Making drafts…</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Make drafts" disabled={!typed.trim() || typing} onPress={makeTyped} style={[s.button, (!typed.trim() || typing) && s.off]}><Text style={s.buttonText}>Make drafts</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Record instead" disabled={typing} onPress={() => setStep('start')} style={s.link}><Text style={s.linkText}>Record instead</Text></Pressable>
    </View>
  </View>;
  // Locked while recording or uploading: switching class then would re-key the screen and lose or mis-file the note.
  const chips = step === 'start' && onBatch && batches && batches.length > 1 ? <View style={s.chips}>
    {batches.map(b => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Speak about ${b.name}`} accessibilityState={{ selected: b.id === batchId, disabled: busy }} aria-pressed={b.id === batchId}
      disabled={busy} onPress={() => { if (!busy && b.id !== batchId) onBatch(b.id); }} style={[s.chip, b.id === batchId && s.chipOn, busy && s.chipBusy]}><Text style={[s.chipText, b.id === batchId && s.chipTextOn]}>{b.name}</Text></Pressable>)}
  </View> : null;
  // FB18-E D7: feedback first. The class is already chosen (first active class); the switch sits below the recorder, never before it.
  return <View style={s.box}>{header}
    {capped && <Text style={[s.note, s.warn]}>Reached 180 seconds. We used what was said.</Text>}
    {!online && <Text style={[s.note, s.warn]}>You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent.</Text>}
    <View style={s.card}>
      <Text style={s.cardTitle}>Just talk. We split it by child.</Text>
      <Text style={s.body}>Up to 180 seconds. Audio is deleted when you approve or discard, and within 24 hours. Nothing reaches a parent until you approve.</Text>
      {step === 'making' ? <Text style={s.body}>Recording saved. Making a draft…</Text>
        : <Recorder upload={upload} onCapped={() => setCapped(true)} onUploaded={make} onBusy={setBusy} />}
      <Pressable accessibilityRole="button" accessibilityLabel="Type instead" onPress={typeInstead} style={s.link}><Text style={s.linkText}>Type instead</Text></Pressable>
    </View>
    {chips}
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 12 }, head: { gap: 4 }, h1: { color: c.white, fontSize: 22, fontWeight: '800' }, body: { color: c.muted, fontSize: 13, lineHeight: 20 },
  card: { gap: 10, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.muted }, cardTitle: { color: c.white, fontSize: 15, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: c.muted, justifyContent: 'center' },
  chipOn: { backgroundColor: c.white, borderColor: c.white }, chipBusy: { opacity: 0.5 }, chipText: { color: c.white, fontSize: 13, fontWeight: '700' }, chipTextOn: { color: c.black },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, grow: { flex: 1, gap: 2 },
  note: { padding: 12, borderRadius: 12, fontSize: 13, lineHeight: 20, overflow: 'hidden', color: c.black }, ok: { backgroundColor: '#9fe6b8' }, warn: { backgroundColor: '#f2d27a' },
  pill: { fontSize: 11.5, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 11, overflow: 'hidden', color: c.black }, pillOk: { backgroundColor: '#9fe6b8' }, pillHeld: { backgroundColor: '#f2d27a' },
  input: { minHeight: 120, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.muted, color: c.white, fontSize: 14, lineHeight: 20, textAlignVertical: 'top' }, off: { opacity: 0.5 },
  button: { minHeight: 48, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, buttonText: { fontSize: 14, color: c.black, fontWeight: '800' },
  link: { minHeight: 44, justifyContent: 'center' }, linkText: { color: c.white, fontSize: 13, textDecorationLine: 'underline' },
});
