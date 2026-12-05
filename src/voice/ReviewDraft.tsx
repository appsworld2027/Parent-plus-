import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { approveVoiceDraft, isSafetyFlag, otherChildRefusal, defaultReviewClient, discardVoiceNote, type PendingDraft, type ReviewClient, type ReviewItem } from './service';

// W1-T7: the tutor sees one note per child, edits the text, assigns unassigned text to a child or skips it, then sends.
// Sending shows each child's note only to that child's parent, inside the app. Discarding removes the recording and the draft.
export function ReviewDraft({ draft, students, client, onFinished }: {
  draft: PendingDraft; students: { id: string; name: string }[]; client?: ReviewClient; onFinished: (result: 'sent' | 'discarded') => void;
}) {
  const [rc] = useState<ReviewClient>(() => client ?? defaultReviewClient());
  const [items, setItems] = useState<ReviewItem[]>(() => draft.items.map(i => ({ id: i.id, studentId: i.studentId, text: i.text, scope: i.scope, flag: i.flag, decision: isSafetyFlag(i.flag) ? 'skip' as const : (i.studentId || i.scope === 'batch') ? 'approve' as const : null })));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const nameOf = (id: string | null) => students.find(s => s.id === id)?.name;
  const patch = (id: string, p: Partial<ReviewItem>) => setItems(list => list.map(i => i.id === id ? { ...i, ...p } : i));
  const refusalOf = (i: ReviewItem) => i.decision === 'approve' ? otherChildRefusal(i, students) : null;
  const ready = items.length > 0 && items.some(i => i.decision === 'approve') && items.every(i => !refusalOf(i)) && items.every(i => i.decision === 'skip' || (i.decision === 'approve' && !isSafetyFlag(i.flag) && (!!i.studentId || i.scope === 'batch') && !!i.text.trim()));
  const sending = items.filter(i => i.decision === 'approve').length;
  // S-21/S-22: a sentence with no child waits under "Needs assigning"; the reason is never a guess.
  const unassigned = items.filter(i => !i.studentId && i.scope !== 'batch' && !isSafetyFlag(i.flag) && i.decision !== 'skip');
  const sentences = (t: string) => Math.max(1, (t.match(/[^.!?।]+[.!?।]*/g) ?? []).filter(x => x.trim()).length);
  const unassignedCount = unassigned.reduce((n, i) => n + sentences(i.text), 0);
  const firstUnassigned = unassigned[0]?.id;
  const reasonFor = (text: string) => {
    const has = (n: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}\\p{N}])`, 'iu').test(text);
    const given = students.map(st => st.name.trim().split(/\s+/)[0] ?? '').filter(Boolean);
    const shared = given.find((g, n) => given.findIndex(x => x.toLowerCase() === g.toLowerCase()) !== n && has(g));
    return shared ? `Two children are called ${shared}. Not guessed.` : 'No name on this roster. Not guessed.';
  };

  async function run(job: () => Promise<void>, fallback: string) {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await job(); } catch (e) { if (mounted.current) setMessage(e instanceof Error && e.message ? e.message : fallback); } finally { if (mounted.current) setBusy(false); }
  }
  const send = () => run(async () => { await approveVoiceDraft({ academy: draft.academyId, batch: draft.batchId, draftId: draft.draftId, items, batchStudents: students }, rc); onFinished('sent'); }, 'Could not send. Try again.');
  const discard = () => run(async () => { await discardVoiceNote(draft.noteId, rc); onFinished('discarded'); }, 'Could not discard the recording. Try again.');

  return <View style={s.box}>
    <Text style={s.title}>Review your voice note</Text>
    <Text style={s.body}>Each child's note goes only to that child's parent, inside Parent Plus. Nothing is sent by WhatsApp.</Text>
    {items.map((item, n) => {
      const batchNote = item.scope === 'batch'; const safety = isSafetyFlag(item.flag); const wording = !!item.flag && !safety;
      const name = nameOf(item.studentId); const label = batchNote ? 'Whole class note' : name ?? `Unassigned note ${n + 1}`;
      const needs = item.id === firstUnassigned;
      return <View key={item.id} style={[s.card, item.decision === 'skip' && s.off]}>
        {needs && <Text accessibilityRole="header" style={s.title}>Needs assigning ({unassignedCount})</Text>}
        <Text style={s.title}>{batchNote ? 'Whole class' : name ?? 'Which child is this for?'}</Text>
        {batchNote && <Text style={s.hint}>Goes to every family in this class, with no child's name. Edit it if you like.</Text>}
        {!item.studentId && !batchNote && !safety && item.decision !== 'skip' && <Text style={s.hint}>{reasonFor(item.text)}</Text>}
        {safety && <Text accessibilityRole="alert" style={s.hint}>Safety note for you. It is not sent to parents. Follow up yourself, then skip it here.</Text>}
        {wording && <Text style={s.hint}>Check the wording before sending: it may sound like a label or a ranking.</Text>}
        {!item.studentId && !batchNote && !safety && <View style={s.row}>{students.map(st => <Pressable key={st.id} accessibilityRole="button" accessibilityLabel={`Assign note ${n + 1} to ${st.name}`} disabled={busy} onPress={() => patch(item.id, { studentId: st.id, decision: 'approve', assign: true })} style={s.chip}><Text style={s.chipText}>{st.name}</Text></Pressable>)}</View>}
        <TextInput accessibilityLabel={`Note for ${label}`} multiline editable={!busy && item.decision !== 'skip' && !safety} maxLength={10000} value={item.text} onChangeText={text => patch(item.id, { text })} style={s.input} />
        {!safety && <Pressable accessibilityRole="button" accessibilityLabel={item.decision === 'skip' ? `Include ${label}` : `Skip ${label}`} disabled={busy} onPress={() => patch(item.id, { decision: item.decision === 'skip' ? (item.studentId ? 'approve' : null) : 'skip' })} style={s.link}>
          <Text style={s.linkText}>{item.decision === 'skip' ? 'Include this note' : 'Skip this note'}</Text>
        </Pressable>}
        {!!refusalOf(item) && <Text accessibilityRole="alert" style={s.hint}>{refusalOf(item)}</Text>}
        {item.decision === null && <Text style={s.hint}>Choose a child or skip this note.</Text>}
      </View>;
    })}
    {!items.length && <Text style={s.body}>No notes were found in this recording.</Text>}
    {!!items.length && !sending && items.every(i => i.decision === 'skip') && <Text style={s.hint}>There is nothing to send.</Text>}
    {unassignedCount > 0 && <Text style={s.hint}>Assign or discard {unassignedCount} unassigned {unassignedCount === 1 ? 'item' : 'items'} first.</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Send to parents" disabled={!ready || busy} onPress={() => { void send(); }} style={[s.button, (!ready || busy) && s.off]}>
      <Text style={s.buttonText}>{busy ? 'Working…' : `Send ${sending} ${sending === 1 ? 'note' : 'notes'} to parents`}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Discard recording and draft" disabled={busy} onPress={() => { void discard(); }} style={s.link}><Text style={s.linkText}>Discard recording and draft</Text></Pressable>
    {!!message && <Text accessibilityRole="alert" style={s.hint}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 12 }, title: { color: c.white, fontSize: 15, fontWeight: '800' }, body: { color: c.muted, fontSize: 13, lineHeight: 20 }, hint: { color: c.muted, fontSize: 13, lineHeight: 20 },
  card: { gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.muted }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, chipText: { color: c.black, fontWeight: '700', fontSize: 13 },
  input: { minHeight: 80, borderRadius: 12, padding: 10, color: c.white, borderWidth: 1, borderColor: c.muted, textAlignVertical: 'top' },
  button: { minHeight: 48, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 14, color: c.black, fontWeight: '800' }, link: { minHeight: 44, justifyContent: 'center' }, linkText: { color: c.white, fontSize: 13, textDecorationLine: 'underline' }, off: { opacity: 0.5 },
});
