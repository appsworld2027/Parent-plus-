import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { deviceStorage } from '../deviceStorage';
import { supabase } from '../auth/client';
import { clearCoachDraft, loadCoachDraft, loadCoachPath, reconcileServer, saveCoachDraft, type RpcClient, type ServerPath } from './sync';
import { shareRoadmapPath } from './bridge';
import { addStage, removeStage, approvePath, draftWithFallback, latestUnshared, linesToList, listToLines, markShared, parentView, saveDraft, templateDrafter, validateStages, TALK_QUESTIONS, TALK_HINT, SAMPLE_NOTE, SAMPLE_PATHS, samplePath, type PathDrafter, type Stage, type TeachingPath } from './path';
import { loadPath, savePathLocal, type KV } from './store';

const Btn = ({ label, onPress, disabled, secondary }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, secondary && s.btn2, disabled && { opacity: 0.6 }]}><Text style={secondary ? s.btn2Text : s.btnText}>{label}</Text></Pressable>;
const StageList = ({ stages }: { stages: Stage[] }) => <>{stages.map((g, i) => <View key={i} style={s.stage}><Text style={s.bold}>{i + 1}. {g.name}</Text>{!!g.when && <Text style={s.small}>{g.when}</Text>}
  {g.acts.map((a, k) => <Text key={k} style={s.line}>• {a}</Text>)}{g.signs.length > 0 && <Text style={s.small}>Signs I look for:</Text>}{g.signs.map((a, k) => <Text key={k} style={s.line}>○ {a}</Text>)}</View>)}</>;

export type ParentsState = { kind: 'none' } | { kind: 'unchecked' } | { kind: 'other'; at: string };
export function PathView({ path, onDescribe, onEditDraft, onShare, sharing, parents = { kind: 'none' }, draftSavedOnServer = false }: { parents?: ParentsState; path: TeachingPath; onDescribe: () => void; onEditDraft: () => void; onShare?: () => void; sharing?: boolean; draftSavedOnServer?: boolean }) {
  const live = parentView(path); const pending = latestUnshared(path); const lastShared = [...path.versions].reverse().find(v => v.shared);
  return <View>
    {!lastShared && parents.kind === 'none' && <Text style={s.small}>Only you can see this for now. Parents do not see it yet.</Text>}
    {!lastShared && parents.kind === 'unchecked' && <Text style={s.small}>We could not check what parents see right now. Leave this batch and open it again to retry.</Text>}
    {parents.kind === 'other' && <Text style={s.small}>Parents can see a version approved on {parents.at.slice(0, 10)} that is not on this device.</Text>}
    {lastShared && !pending && <Text style={s.small}>Parents of children in this batch can see version {lastShared.version}. Drafts are never shown.</Text>}
    {lastShared && pending && <Text style={s.small}>Parents still see version {lastShared.version}. Version {pending.version} is not shared yet.</Text>}
    {Platform.OS === 'web' && <Text style={s.small}>{draftSavedOnServer ? 'Drafts are saved to your account. Parents cannot see drafts.' : 'In this web preview it is kept in this browser only; closing this browser tab clears it.'}</Text>}
    {!live && !path.draft && <Text style={s.line}>No teaching path yet</Text>}
    {live && <><Text style={s.bold}>Approved version {live.version}</Text><StageList stages={live.stages} /></>}
    {path.draft && <><Text style={s.bold}>Draft (not approved)</Text><Text style={s.small}>{path.draft.source}</Text></>}
    {pending && onShare && <Btn label={sharing ? 'Sharing…' : 'Share with parents'} onPress={onShare} disabled={sharing} />}
    {path.draft && <Btn label="Continue editing draft" onPress={onEditDraft} secondary />}
    <Btn label={live ? 'Describe changes to how you teach' : 'Describe how you teach'} onPress={onDescribe} secondary={!!path.draft} />
  </View>;
}
export function StageEditor({ initial, source, busy, error, onChange, onApprove, onCancel }: { initial: Stage[]; source: string; busy: boolean; error: string; onChange: (stages: Stage[]) => void; onApprove: (stages: Stage[]) => void; onCancel: () => void }) {
  const [stages, setStages] = useState<Stage[]>(initial);
  const set = (i: number, patch: Partial<Stage>) => { const next = stages.map((g, k) => k === i ? { ...g, ...patch } : g); setStages(next); onChange(next); };
  return <View>
    <Text style={s.small}>{source}. Edit anything; nothing is official until you approve.</Text>
    <Text style={s.small}>Draft. Parents cannot see it. Edit anything that does not sound like you.</Text>
    {stages.map((g, i) => <View key={`${stages.length}-${i}`} style={s.stage}>
      {stages.length > 1 && <Btn label={`Remove stage ${i + 1}`} onPress={() => { const n = removeStage(stages, i); setStages(n); onChange(n); }} disabled={busy} secondary />}
      <TextInput accessibilityLabel={`Stage ${i + 1} name`} value={g.name} onChangeText={v => set(i, { name: v })} placeholder="Stage name" style={s.input} editable={!busy} />
      <TextInput accessibilityLabel={`Stage ${i + 1} timing`} value={g.when} onChangeText={v => set(i, { when: v })} placeholder="About when (a guide, not a deadline)" style={s.input} editable={!busy} />
      <TextInput accessibilityLabel={`Stage ${i + 1} activities`} defaultValue={listToLines(g.acts)} onChangeText={v => set(i, { acts: linesToList(v) })} multiline placeholder="What we do (one per line)" style={[s.input, { minHeight: 60 }]} editable={!busy} />
      <TextInput accessibilityLabel={`Stage ${i + 1} signs`} defaultValue={listToLines(g.signs)} onChangeText={v => set(i, { signs: linesToList(v) })} multiline placeholder="Signs I look for (one per line)" style={[s.input, { minHeight: 60 }]} editable={!busy} />
    </View>)}
    {stages.length < 6 && <Btn label="Add stage" onPress={() => { const n = addStage(stages); setStages(n); onChange(n); }} disabled={busy} secondary />}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Btn label="Approve path" onPress={() => onApprove(stages)} disabled={busy} />
    <Btn label="Back" onPress={onCancel} disabled={busy} secondary />
  </View>;
}
type Mode = 'view' | 'talk' | 'sample' | 'edit';
// v4 `talk` screen. Voice ("Record answer") is lane P38's; the slot stays hidden until it exists (PROVISIONAL, 5 Dec 2026).
// Steps 0 to 3 are the four questions; step 4 is the summary ("N of 4 answered") before the draft is made.
export function TalkStep({ step, answers, free = '', onFree, busy, error, onAnswer, onNext, onSkip, onPrev, onDraft, onSummaryDraft, onSample, onBack }: { step: number; answers: string[]; free?: string; onFree?: (v: string) => void; busy: boolean; error: string; onAnswer: (v: string) => void; onNext: () => void; onSkip: () => void; onPrev: () => void; onDraft: () => void; onSummaryDraft: () => void; onSample: () => void; onBack: () => void }) {
  const summary = step >= TALK_QUESTIONS.length, answered = answers.filter(a => a.trim()).length;
  return <View>
    <Text accessibilityRole="header" style={s.bold}>Tell us how you teach</Text>
    {summary ? <View>
      <Text style={s.line}>{answered} of {TALK_QUESTIONS.length} answered</Text>
      <Text style={s.small}>The draft uses your words. Nothing is official until you approve it.</Text>
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <Btn label={busy ? 'Drafting…' : 'Create my draft path (simulated AI)'} onPress={onSummaryDraft} disabled={busy} />
      <Btn label="Previous question" onPress={onPrev} disabled={busy} secondary />
    </View> : <View>
      <Text style={s.small}>Question {step + 1} of {TALK_QUESTIONS.length}. {TALK_HINT}</Text>
      <Text style={s.line}>{TALK_QUESTIONS[step]}</Text>
      <TextInput accessibilityLabel="Your words (check and correct)" value={answers[step]} onChangeText={onAnswer} multiline placeholder="Your own words" style={[s.input, { minHeight: 80 }]} editable={!busy} />
      {step > 0 && <Btn label="Previous question" onPress={onPrev} disabled={busy} secondary />}
      <Btn label="Next question" onPress={onNext} disabled={busy} secondary />
      <Btn label="Skip" onPress={onSkip} disabled={busy} secondary />
      {!!onFree && <View><Text style={s.small}>Prefer to say it all at once? Write it in one box instead.</Text>
        <TextInput accessibilityLabel="Describe how you teach" value={free} onChangeText={onFree} multiline placeholder="In your own words" style={[s.input, { minHeight: 60 }]} editable={!busy} /></View>}
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <Btn label={busy ? 'Drafting…' : 'Draft my path'} onPress={onDraft} disabled={busy} />
    </View>}
    <Btn label="I would rather start from a sample" onPress={onSample} disabled={busy} secondary />
    <Btn label="Back" onPress={onBack} disabled={busy} secondary />
  </View>;
}
// Teaching path card for one batch (device storage only; B3 adds the database and parent view).
export function TeachingPathCard({ academy, batch, storage = deviceStorage as KV, drafter = templateDrafter, now = () => new Date(), client = supabase as unknown as RpcClient | null }: { academy: string; batch: string; storage?: KV; drafter?: PathDrafter; now?: () => Date; client?: RpcClient | null }) {
  const [path, setPath] = useState<TeachingPath | null>(null); const [loadFailed, setLoadFailed] = useState(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null); const [mode, setMode] = useState<Mode>('view'); const [parents, setParents] = useState<ParentsState>({ kind: 'none' }); const [answers, setAnswers] = useState<string[]>(['', '', '', '']); const [step, setStep] = useState(0); const [free, setFree] = useState('');
  const [busy, setBusy] = useState(false); const [sharing, setSharing] = useState(false); const [draftSynced, setDraftSynced] = useState(false); const latest = useRef<TeachingPath | null>(null); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  useEffect(() => { let on = true; setPath(null); setLoadFailed(false); setMode('view'); setError(''); setNotice(''); setDraftSynced(false); void loadPath(storage, academy, batch).then(async p => {
    let server: ServerPath | null = null, unchecked = false;
    try { server = await loadCoachPath(client, batch); } catch { unchecked = true; }
    const serverDraft = await loadCoachDraft(client, batch);
    let r = reconcileServer(p, server);
    if (!r.path.draft && serverDraft && serverDraft.stages.length > 0) {
      r = { ...r, path: saveDraft(r.path, serverDraft.stages, serverDraft.source || 'Saved draft'), changed: true };
    }
    if (r.changed) { try { await savePathLocal(storage, academy, r.path); } catch { /* still shown; saved on the next change */ } }
    if (on) { latest.current = r.path; setDraftSynced(!!serverDraft || (!!client && !unchecked)); setParents(unchecked ? { kind: 'unchecked' } : r.other ? { kind: 'other', at: r.other.approved_at } : { kind: 'none' }); setPath(r.path); }
  }).catch(() => { if (on) setLoadFailed(true); }); return () => { on = false; if (timer.current) clearTimeout(timer.current); }; }, [academy, batch]);
  if (loadFailed) return <View style={s.card}><Text style={s.title}>Teaching path</Text><Text accessibilityRole="alert" style={s.error}>Your teaching path could not be loaded, so nothing was changed. Leave this batch and open it again.</Text></View>;
  if (!path) return <View style={s.card}><Text style={s.title}>Teaching path</Text><Text style={s.small}>Loading…</Text></View>;
  async function persist(next: TeachingPath) { latest.current = next; setPath(next); try { await savePathLocal(storage, academy, next); setError(''); if (next.draft) { const synced = await saveCoachDraft(client, batch, next.draft.stages, next.draft.source); if (synced) setDraftSynced(true); } return true; } catch { setError('Could not save on this device. Your edits are still on screen; try again.'); return false; } }
  // Keystroke autosave waits for a pause so a phone is not rewritten on every letter.
  function autosave(next: TeachingPath) { latest.current = next; setPath(next); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { void persist(next); }, 600); }
  async function makeDraft(blankMessage = 'Describe how you teach, in a few sentences.') {
    if (busy) return; const oneBox = free.trim(), talk = oneBox || answers.filter(a => a.trim()).join('\n'); if (!talk.trim()) { setError(blankMessage); return; }
    setBusy(true); setError(''); const r = await draftWithFallback(drafter, talk, oneBox ? undefined : answers); const ok = await persist(saveDraft(path!, r.stages, r.source)); setBusy(false);
    if (r.failed) setNotice('The draft could not be made. Write your stages by hand.'); else setNotice('');
    if (ok) setMode('edit');
  }
  async function approve(stages: Stage[]) {
    if (busy) return; const problem = validateStages(stages); if (problem) { setError(problem); return; }
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setBusy(true); setError('');
    try {
      const approved = approvePath(saveDraft(path!, stages, path!.draft?.source ?? 'Written by you'), now());
      const ok = await persist(approved);
      if (ok) { void clearCoachDraft(client, batch); setMode('view'); setNotice('Path approved. Earlier versions are kept.'); setBusy(false); await share(approved, true); return; }
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not approve.'); }
    setBusy(false);
  }
  // Safe fallback: the approved path always stays on this device; if sharing fails the coach is told and can retry.
  async function share(p: TeachingPath, afterApprove = false) {
    if (sharing) return; setSharing(true);
    // A roadmap-based version also stores its curriculum version (W2.7); a hand-written one uses the plain publish.
    const r = await shareRoadmapPath(client, p);
    if (r.ok) { const v = p.versions[p.versions.length - 1]; if (v && !v.shared) await persist(markShared(latest.current ?? p, v.version)); setNotice(afterApprove ? 'Path approved and shared with parents of this batch.' : 'Shared with parents of this batch.'); }
    else setNotice(`${afterApprove ? 'Path approved and kept on this device. ' : ''}${r.reason} Tap Share with parents to try again.`);
    setSharing(false);
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Teaching path</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {mode === 'view' && !!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {mode === 'view' && <PathView path={path} parents={parents} sharing={sharing} draftSavedOnServer={draftSynced} onShare={() => { void share(path); }} onDescribe={() => { setAnswers(['', '', '', '']); setFree(''); setStep(0); setError(''); setNotice(''); setMode('talk'); }} onEditDraft={() => { setError(''); setMode('edit'); }} />}
    {mode === 'talk' && <TalkStep step={step} answers={answers} free={free} onFree={v => { setFree(v); setError(''); }} busy={busy} error={error} onAnswer={v => { setAnswers(answers.map((x, i) => i === step ? v : x)); setError(''); }} onNext={() => { if (!answers[step].trim()) { setError('Record or type an answer, or tap Skip.'); return; } setError(''); setStep(step + 1); }} onSkip={() => { setError(''); setStep(step + 1); }} onPrev={() => { setError(''); setStep(Math.max(0, step - 1)); }} onDraft={() => { void makeDraft(); }} onSummaryDraft={() => { void makeDraft('Answer at least one question, or start from a sample.'); }} onSample={() => { setError(''); setMode('sample'); }} onBack={() => setMode('view')} />}
    {mode === 'sample' && <View>
      <Text accessibilityRole="header" style={s.bold}>Start from a sample</Text>
      <Text style={s.small}>{SAMPLE_NOTE}</Text>
      {Object.entries(SAMPLE_PATHS).map(([k, v]) => <View key={k} style={s.stage}><Text style={s.line}>{v.name}</Text><Text style={s.small}>{v.stages.map(g => g.name).join(' → ')}</Text><Btn label={`Use ${v.name}`} onPress={() => { const r = samplePath(k)!; void persist(saveDraft(path!, r.stages, r.source)).then(ok => { if (ok) setMode('edit'); }); }} disabled={busy} /></View>)}
      <Btn label="Back to talking" onPress={() => setMode('talk')} disabled={busy} secondary />
    </View>}
    {mode === 'edit' && path.draft && <StageEditor initial={path.draft.stages} source={path.draft.source} busy={busy} error={error} onChange={st => { autosave(saveDraft(path, st, path.draft!.source)); }} onApprove={a => { void approve(a); }} onCancel={() => { if (timer.current) { clearTimeout(timer.current); timer.current = null; void persist(path); } setMode('view'); }} />}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 },
  small: { color: c.text, opacity: 0.7, marginTop: 4 }, line: { color: c.text, marginTop: 4 }, stage: { marginTop: 8, paddingTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, error: { color: '#B3261E', marginTop: 8 },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 10, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' },
  btn2: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, btn2Text: { color: c.text, fontWeight: '700' },
});
