import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import { loadObservationContext } from '../observations/service';
import { eligibleRecipients, type ObservationContext } from '../observations/model';
import { loadFamilies } from '../roster/familiesService';
import { createAndUploadVoiceNote, createTypedVoiceNote, draftForNote, loadPendingDrafts, requestTypedDraft, requestVoiceDraft, type PendingDraft, type RecordedAudio } from '../voice/service';
import { SpeakScreen } from '../voice/SpeakScreen';

// Today "Speak feedback" opens the v4 Speak screen (prototype V.speak) straight away (QA-DEF-2208 / QA-DEF-902, P104),
// not the typed Post form. QA-PC-001 (PROVISIONAL, v4 V.speak bsel): the recorder opens at once on the first active class;
// with several classes the coach switches by chips on the same screen. Nothing is sent until they approve.
export type SpeakDeps = {
  loadContext: (academy: string) => Promise<ObservationContext>;
  loadLinked: (academy: string) => Promise<ReadonlySet<string>>;
  upload: (batch: string, audio: RecordedAudio) => Promise<{ voiceNoteId: string }>;
  makeDraft: (noteId: string) => Promise<PendingDraft>;
  typeDraft?: (batch: string, text: string) => Promise<PendingDraft>;
};
// Same rule as the Post screen's Speak: a late server draft is opened rather than asking to retry (QA-DEF-2701).
export async function makeVoiceDraft(id: string, text?: string): Promise<PendingDraft> {
  let made: { draftId: string };
  try { made = text !== undefined ? await requestTypedDraft(id, text) : await requestVoiceDraft(id); }
  catch (e) {
    const late = await draftForNote(id).catch(() => null);
    if (late) return late;
    throw new Error(e instanceof Error && e.message ? e.message : (text !== undefined ? 'The draft could not be made. Your text is kept. Try again.' : 'The draft could not be made. Your recording is kept. Try again.'));
  }
  const found = (await loadPendingDrafts()).find(d => d.draftId === made.draftId);
  if (!found) throw new Error('The draft was made but could not be opened. Open Needs you to review it. Nothing was sent to parents.');
  return found;
}
export const defaultSpeakDeps: SpeakDeps = {
  loadContext: loadObservationContext,
  loadLinked: async academy => new Set((await loadFamilies(academy)).filter(r => r.status === 'connected').map(r => r.student_id)),
  upload: (batch, audio) => createAndUploadVoiceNote(batch, audio),
  makeDraft: makeVoiceDraft,
  typeDraft: async (batch, text) => makeVoiceDraft((await createTypedVoiceNote(batch)).voiceNoteId, text),
};

export function SpeakLauncher({ academy, timezone, online, onClose, deps = defaultSpeakDeps, onOpenProfile, coachName, academyName }: { academy: string; timezone: string; online: boolean; onClose: () => void; deps?: SpeakDeps;
  /** FB18-E: opens the students and batch profile from the sent screen. */ onOpenProfile?: () => void; coachName?: string; academyName?: string }) {
  const [context, setContext] = useState<ObservationContext | null>(null);
  const [failed, setFailed] = useState(false);
  const [batch, setBatch] = useState<string | null>(null);
  const [linked, setLinked] = useState<ReadonlySet<string> | undefined>(undefined); // unknown stays unknown: no delivery pill is guessed
  const gen = useRef(0);
  function load() {
    const mine = ++gen.current; setFailed(false); setContext(null);
    deps.loadContext(academy).then(ctx => {
      if (gen.current !== mine) return;
      setContext(ctx);
      const active = ctx.batches.filter(b => !b.archived_at);
      if (active.length) setBatch(active[0].id);
    }).catch(() => { if (gen.current === mine) setFailed(true); });
    deps.loadLinked(academy).then(ids => { if (gen.current === mine) setLinked(ids); }).catch(() => { if (gen.current === mine) setLinked(undefined); });
  }
  useEffect(() => { load(); return () => { gen.current++; }; }, [academy]); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) return <View style={s.card}>
    <Text accessibilityRole="header" style={s.h1}>Speak feedback</Text>
    <Text accessibilityRole="alert" style={s.err}>Your classes could not be loaded. Nothing was recorded or sent.</Text>
    <Btn label="Try again" onPress={load} /><Btn label="Back" onPress={onClose} />
  </View>;
  if (!context) return <View style={s.card}><Text accessibilityRole="header" style={s.h1}>Speak feedback</Text><Text style={s.body}>Loading…</Text></View>;
  const active = context.batches.filter(b => !b.archived_at);
  const chosen = active.find(b => b.id === batch) ?? active[0];
  if (!chosen) return <View style={s.card}>
    <Text accessibilityRole="header" style={s.h1}>Speak feedback</Text>
    <Text style={s.body}>Create a batch and add children first. Then you can speak about the class.</Text>
    <Btn label="Back" onPress={onClose} />
  </View>;
  const students = eligibleRecipients(context, chosen.id, '', timezone).map(st => ({ id: st.id, name: st.name }));
  const runTyped = deps.typeDraft ?? defaultSpeakDeps.typeDraft!;
  return <SpeakScreen key={`speak:${chosen.id}`} batchName={chosen.name} students={students} online={online} linkedIds={linked}
    batches={active.map(b => ({ id: b.id, name: b.name }))} batchId={chosen.id} onBatch={setBatch}
    upload={audio => deps.upload(chosen.id, audio)} makeDraft={deps.makeDraft} typeDraft={text => runTyped(chosen.id, text)} onClose={onClose}
    onUpdateProfile={onOpenProfile} coachName={coachName} academyName={academyName} />;
}
const Btn = ({ label, onPress }: { label: string; onPress: () => void }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.button}><Text style={s.buttonText}>{label}</Text></Pressable>;
const s = StyleSheet.create({
  card: { gap: 8 }, h1: { color: c.white, fontSize: 22, fontWeight: '800', letterSpacing: -.3 }, title: { color: c.white, fontSize: 13.5, fontWeight: '700' },
  body: { color: c.muted, fontSize: 12.5, lineHeight: 18 }, err: { color: '#F2B8B5', fontSize: 12.5 },
  row: { minHeight: v4.size.tap, borderRadius: v4.radius.button, padding: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, justifyContent: 'center' },
  button: { minHeight: v4.size.tap, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised },
  buttonText: { color: c.white, fontSize: 13.5, fontWeight: '800' },
});
