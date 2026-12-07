import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { diagnostics } from '../diagnostics';
import { saveObservation } from '../observations/service';
import { loadLastNotes } from '../today/spotlightService';
import type { Marks } from '../classes/model';
import { MAX_UPDATE, QUICK_TAPS, observationIdFor, tapNote, draftUpdate, noticeCandidates, saveTapNotes, templateDrafter, templateUpdate, validateUpdate, type UpdateDrafter } from './plan';

type Child = { id: string; name: string };
export type KitProps = {
  academy: { id: string; name: string; timezone: string }; session: { id: string; batch_id: string }; className: string; date: string;
  roster: Child[]; marks: Marks; allNames?: string[];
  loadNotes?: (academy: string, ids: Set<string>) => Promise<Map<string, string>>;
  saveNote?: (observation: string, student: string, note: string) => Promise<void>;
  drafter?: UpdateDrafter; open?: (url: string) => void;
};
function Btn({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[s.btn, disabled && s.off]}><Text style={s.btnText}>{title}</Text></Pressable>;
}
// Shown only after the coach has saved attendance. It never writes attendance; AI/template only drafts; nothing is sent by the app.
// S-18: class topics are fixed labels (never a child's name) and are tapped, not typed. They only shape the group update.
const TOPICS = [{ id: 'warmup', label: 'Warm-up' }, { id: 'new-skill', label: 'New skill' }, { id: 'practice', label: 'Practice' }, { id: 'game', label: 'Game' }, { id: 'revision', label: 'Revision' }, { id: 'showcase', label: 'Showcase' }];
export function ClassCloseKit({ academy, session, className, date, roster, marks, allNames, loadNotes = loadLastNotes, saveNote, drafter = templateDrafter }: KitProps) {
  const present = roster.filter(r => marks[r.id] === 'present' || marks[r.id] === 'late');
  const presentKey = present.map(p => p.id).join(',');
  const [rows, setRows] = useState<{ id: string; name: string }[] | null>(present.length ? null : []);
  const [loadFailed, setLoadFailed] = useState(false);
  const [topics, setTopics] = useState<Set<string>>(new Set());
  const [taps, setTaps] = useState<Record<string, string[]>>({});
  const [done, setDone] = useState<Set<string>>(new Set());
  const [notesMsg, setNotesMsg] = useState('');
  const [text, setText] = useState(''); const [draftMsg, setDraftMsg] = useState('');
  const [preview, setPreview] = useState(false); const [busy, setBusy] = useState(false); const [shareMsg, setShareMsg] = useState('');
  const ids = useRef(new Map<string, { id: string; note: string }>()); const working = useRef(false);
  const save = saveNote ?? (async (observation: string, student: string, note: string) => {
    await saveObservation(academy.id, { id: observation, batch: session.batch_id, session: session.id, audience: 'student', recipients: [student], note, revision: 0, status: 'recorded' }, 'recorded');
  });
  useEffect(() => {
    let active = true; setRows(null); setLoadFailed(false);
    if (!present.length) { setRows([]); return; }
    loadNotes(academy.id, new Set(present.map(p => p.id)))
      .then(notes => { if (active) setRows(noticeCandidates(roster, marks, notes, academy.timezone)); })
      .catch(() => { if (active) { setLoadFailed(true); setRows([]); } });
    return () => { active = false; };
  }, [academy.id, session.id, presentKey]);
  const names = useMemo(() => [...new Set([...(allNames ?? []), ...roster.map(r => r.name)])], [allNames, roster]);
  const topicText = TOPICS.filter(t => topics.has(t.id)).map(t => t.label.toLowerCase());
  const facts = { academy: academy.name, className, date, presentCount: present.length, topic: topicText.length ? `we did ${topicText.length > 1 ? `${topicText.slice(0, -1).join(', ')} and ${topicText[topicText.length - 1]}` : topicText[0]}` : '' };
  const [touched, setTouched] = useState(false); // QA-DEF-3602: once the coach has typed, an empty box says why Preview is off
  const problem = text || touched ? validateUpdate(text, names, [academy.name, className]) : null;
  const toggle = (child: string, tap: string) => { if (done.has(child)) return; setTaps(t => { const cur = t[child] ?? []; return { ...t, [child]: cur.includes(tap) ? cur.filter(x => x !== tap) : [...cur, tap] }; }); };
  const pending = (rows ?? []).filter(r => !done.has(r.id) && (taps[r.id]?.length ?? 0) > 0);
  async function saveNotes() {
    if (working.current || !pending.length) return; working.current = true; setBusy(true); setNotesMsg('');
    try {
      const batch = pending.map(r => ({ student: r.id, observation: observationIdFor(ids.current, r.id, tapNote(taps[r.id]), randomUUID), taps: taps[r.id] }));
      const out = await saveTapNotes(batch, save);
      setDone(d => new Set([...d, ...out.saved]));
      setNotesMsg(out.failed.length ? `Saved ${out.saved.length}. ${out.failed.length} could not be saved; your taps are kept. Tap Save notes to retry. Reference: ${diagnostics.record('OBSERVATION_FAILURE').reference}` : `Saved ${out.saved.length} private ${out.saved.length === 1 ? 'note' : 'notes'}. Only you can see them.`);
    } finally { working.current = false; setBusy(false); }
  }
  async function draft() {
    if (busy) return; setBusy(true); setDraftMsg('');
    try { const out = await draftUpdate(facts, drafter, names); if (out.source === 'draft') setText(out.text); setDraftMsg(out.source === 'draft' ? 'Draft ready. Edit it, then preview. Nothing is shared yet.' : out.message); }
    finally { setBusy(false); }
  }
  return <View testID="class-close-kit" accessibilityLabel="One-minute class close" style={s.card}>
    <Text accessibilityRole="header" style={s.title}>One-minute class close</Text>
    <Text style={s.muted}>Attendance is saved. Notice a few children, then share a group update.</Text>
    <Text style={s.sub}>What did the class do?</Text>
    <Text style={s.muted}>Tap what applies.</Text>
    <View testID="class-topics" style={s.chips}>{TOPICS.map(t => { const on = topics.has(t.id); return <Pressable key={t.id} accessibilityRole="button" aria-pressed={on} accessibilityLabel={`Topic: ${t.label}`} accessibilityState={{ selected: on }} onPress={() => setTopics(v => { const n = new Set(v); if (n.has(t.id)) n.delete(t.id); else n.add(t.id); return n; })} style={[s.chip, on && s.chipOn]}><Text style={[s.chipText, on && s.chipTextOn]}>{t.label}</Text></Pressable>; })}</View>
    <Text style={s.muted}>A class topic is never counted as any child’s achievement.</Text>
    <Text style={s.sub}>Notice today</Text>
    {rows === null && <Text style={s.muted}>Loading…</Text>}
    {loadFailed && <Text accessibilityRole="alert" style={s.err}>Could not pick children to notice. Reopen the class to retry.</Text>}
    {rows !== null && !loadFailed && !rows.length && <Text style={s.muted}>No one to notice today.</Text>}
    {(rows ?? []).map(r => <View key={r.id} testID="notice-row" style={s.row}>
      <Text style={s.name}>{r.name}{done.has(r.id) ? ' · saved' : ''}</Text>
      <View style={s.chips}>{QUICK_TAPS.map(t => { const on = taps[r.id]?.includes(t.id); return <Pressable key={t.id} accessibilityRole="button" aria-pressed={!!on} accessibilityLabel={`${r.name}: ${t.label}`} accessibilityState={{ selected: !!on, disabled: done.has(r.id) }} onPress={() => toggle(r.id, t.id)} style={[s.chip, on && s.chipOn]}><Text style={[s.chipText, on && s.chipTextOn]}>{t.label}</Text></Pressable>; })}</View>
    </View>)}
    {!!(rows ?? []).length && <Btn title={busy ? 'Please wait…' : 'Save notes'} disabled={busy || !pending.length} onPress={() => { void saveNotes(); }} />}
    {!!notesMsg && <Text accessibilityRole={notesMsg.includes('could not') ? 'alert' : undefined} style={s.muted}>{notesMsg}</Text>}
    <Text style={s.sub}>Class update for the group</Text>
    <Text style={s.muted}>Group text never names a child. The draft is a suggestion; you decide what is shared.</Text>
    <Btn title="Draft update" disabled={busy} onPress={() => { void draft(); }} />
    {!!draftMsg && <Text accessibilityRole={draftMsg.startsWith('Drafting did not') ? 'alert' : undefined} style={s.muted}>{draftMsg}</Text>}
    <TextInput accessibilityLabel="Class update text" value={text} multiline onChangeText={v => { setText(v); setTouched(true); setPreview(false); setShareMsg(''); }} placeholder="What did the class do today?" style={s.input} />
    <Text style={s.muted}>{text.length}/{MAX_UPDATE}</Text>
    {!!problem && <Text accessibilityRole="alert" style={s.err}>{problem}</Text>}
    <Btn title="Preview update" disabled={!text.trim() || !!problem} onPress={() => setPreview(true)} />
    {preview && !problem && <View testID="update-preview" style={s.preview}><Text style={s.sub}>Preview</Text><Text accessibilityLabel="Update preview text" style={s.name}>{text}</Text>
      <Text style={s.muted}>Class updates stay inside the app. They are not sent to WhatsApp.</Text></View>}
    {!!shareMsg && <Text accessibilityRole="alert" style={s.muted}>{shareMsg}</Text>}
  </View>;
}
export { templateUpdate };
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 },
  title: { fontSize: 16, fontWeight: '700', color: c.text }, sub: { fontSize: 14, fontWeight: '700', color: c.text, marginTop: 6 },
  muted: { fontSize: 12.5, lineHeight: 19, color: c.muted }, err: { fontSize: 12.5, lineHeight: 19, color: c.rose }, name: { fontSize: 14.5, fontWeight: '700', color: c.text },
  row: { gap: 6 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 11, paddingVertical: 9, minHeight: 44, borderRadius: 11, borderWidth: 1, borderColor: c.outline, backgroundColor: c.raised, justifyContent: 'center' },
  chipOn: { backgroundColor: c.white }, chipText: { fontSize: 12, fontWeight: '700', color: c.text }, chipTextOn: { color: c.black },
  btn: { paddingVertical: 13, paddingHorizontal: 16, minHeight: 44, borderRadius: 14, backgroundColor: c.white, alignItems: 'center' }, btnText: { color: c.black, fontSize: 13.5, fontWeight: '800' }, off: { opacity: 0.5 },
  input: { paddingHorizontal: 11, paddingVertical: 10, minHeight: 88, borderWidth: 1, borderColor: c.border, borderRadius: 12, color: c.text, fontSize: 13, backgroundColor: c.raised },
  preview: { gap: 8, padding: 10, borderRadius: 12, backgroundColor: c.raised },
});
