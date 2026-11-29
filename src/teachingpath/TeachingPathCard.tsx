import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { deviceStorage } from '../deviceStorage';
import { addStage, removeStage, approvePath, draftWithFallback, linesToList, listToLines, parentView, saveDraft, templateDrafter, validateStages, type PathDrafter, type Stage, type TeachingPath } from './path';
import { loadPath, savePathLocal, type KV } from './store';

const Btn = ({ label, onPress, disabled, secondary }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, secondary && s.btn2, disabled && { opacity: 0.6 }]}><Text style={secondary ? s.btn2Text : s.btnText}>{label}</Text></Pressable>;
const StageList = ({ stages }: { stages: Stage[] }) => <>{stages.map((g, i) => <View key={i} style={s.stage}><Text style={s.bold}>{i + 1}. {g.name}</Text>{!!g.when && <Text style={s.small}>{g.when}</Text>}
  {g.acts.map((a, k) => <Text key={k} style={s.line}>• {a}</Text>)}{g.signs.length > 0 && <Text style={s.small}>Signs I look for:</Text>}{g.signs.map((a, k) => <Text key={k} style={s.line}>○ {a}</Text>)}</View>)}</>;

export function PathView({ path, onDescribe, onEditDraft }: { path: TeachingPath; onDescribe: () => void; onEditDraft: () => void }) {
  const live = parentView(path);
  return <View>
    <Text style={s.small}>Only you can see this for now. Parents do not see it yet.</Text>
    {Platform.OS === 'web' && <Text style={s.small}>In this web preview it is kept in this browser only; closing this browser tab clears it.</Text>}
    {!live && !path.draft && <Text style={s.line}>No teaching path yet</Text>}
    {live && <><Text style={s.bold}>Approved version {live.version}</Text><StageList stages={live.stages} /></>}
    {path.draft && <><Text style={s.bold}>Draft (not approved)</Text><Text style={s.small}>{path.draft.source}</Text></>}
    {path.draft && <Btn label="Continue editing draft" onPress={onEditDraft} secondary />}
    <Btn label={live ? 'Describe changes to how you teach' : 'Describe how you teach'} onPress={onDescribe} secondary={!!path.draft} />
  </View>;
}
export function StageEditor({ initial, source, busy, error, onChange, onApprove, onCancel }: { initial: Stage[]; source: string; busy: boolean; error: string; onChange: (stages: Stage[]) => void; onApprove: (stages: Stage[]) => void; onCancel: () => void }) {
  const [stages, setStages] = useState<Stage[]>(initial);
  const set = (i: number, patch: Partial<Stage>) => { const next = stages.map((g, k) => k === i ? { ...g, ...patch } : g); setStages(next); onChange(next); };
  return <View>
    <Text style={s.small}>{source}. Edit anything; nothing is official until you approve.</Text>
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
type Mode = 'view' | 'talk' | 'edit';
// Teaching path card for one batch (device storage only; B3 adds the database and parent view).
export function TeachingPathCard({ academy, batch, storage = deviceStorage as KV, drafter = templateDrafter, now = () => new Date() }: { academy: string; batch: string; storage?: KV; drafter?: PathDrafter; now?: () => Date }) {
  const [path, setPath] = useState<TeachingPath | null>(null); const [loadFailed, setLoadFailed] = useState(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null); const [mode, setMode] = useState<Mode>('view'); const [talk, setTalk] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  useEffect(() => { let on = true; setPath(null); setLoadFailed(false); setMode('view'); setError(''); setNotice(''); void loadPath(storage, academy, batch).then(p => { if (on) setPath(p); }).catch(() => { if (on) setLoadFailed(true); }); return () => { on = false; if (timer.current) clearTimeout(timer.current); }; }, [academy, batch]);
  if (loadFailed) return <View style={s.card}><Text style={s.title}>Teaching path</Text><Text accessibilityRole="alert" style={s.error}>Your teaching path could not be loaded, so nothing was changed. Leave this batch and open it again.</Text></View>;
  if (!path) return <View style={s.card}><Text style={s.title}>Teaching path</Text><Text style={s.small}>Loading…</Text></View>;
  async function persist(next: TeachingPath) { setPath(next); try { await savePathLocal(storage, academy, next); setError(''); return true; } catch { setError('Could not save on this device. Your edits are still on screen; try again.'); return false; } }
  // Keystroke autosave waits for a pause so a phone is not rewritten on every letter.
  function autosave(next: TeachingPath) { setPath(next); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { void persist(next); }, 600); }
  async function makeDraft() {
    if (busy) return; if (!talk.trim()) { setError('Describe how you teach, in a few sentences.'); return; }
    setBusy(true); setError(''); const r = await draftWithFallback(drafter, talk); const ok = await persist(saveDraft(path!, r.stages, r.source)); setBusy(false);
    if (r.failed) setNotice('The draft could not be made. Write your stages by hand.'); else setNotice('');
    if (ok) setMode('edit');
  }
  async function approve(stages: Stage[]) {
    if (busy) return; const problem = validateStages(stages); if (problem) { setError(problem); return; }
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setBusy(true); setError('');
    try { const ok = await persist(approvePath(saveDraft(path!, stages, path!.draft?.source ?? 'Written by you'), now())); if (ok) { setMode('view'); setNotice('Path approved. Earlier versions are kept.'); } }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not approve.'); }
    setBusy(false);
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Teaching path</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {mode === 'view' && !!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {mode === 'view' && <PathView path={path} onDescribe={() => { setTalk(''); setError(''); setNotice(''); setMode('talk'); }} onEditDraft={() => { setError(''); setMode('edit'); }} />}
    {mode === 'talk' && <View>
      <Text style={s.line}>How do you teach a new child? What tells you they are ready for the next thing?</Text>
      <TextInput accessibilityLabel="Describe how you teach" value={talk} onChangeText={v => { setTalk(v); setError(''); }} multiline placeholder="Type a few sentences in your own words" style={[s.input, { minHeight: 100 }]} editable={!busy} />
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <Btn label={busy ? 'Drafting…' : 'Draft my path'} onPress={() => { void makeDraft(); }} disabled={busy} />
      <Btn label="Back" onPress={() => setMode('view')} disabled={busy} secondary />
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
