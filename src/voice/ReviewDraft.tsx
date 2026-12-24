import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { SelectField } from '../ui/SelectField';
import { shipped } from '../library';
import { approveVoiceDraft, feedbackDate, feedbackDateProblem, stampForDate, isSafetyFlag, otherChildRefusal, defaultReviewClient, discardVoiceNote, type PendingDraft, type ReviewClient, type ReviewItem } from './service';

// W1-T7: the tutor sees one note per child, edits the text, assigns unassigned text to a child or skips it, then sends.
// Sending shows each child's note only to that child's parent, inside the app. Discarding removes the recording and the draft.
export function ReviewDraft({ draft, students, client, onFinished, onSent, linkedIds }: {
  draft: PendingDraft; students: { id: string; name: string }[]; client?: ReviewClient; onFinished: (result: 'sent' | 'discarded') => void;
  /** v4 Speak: who got an update (child names, in order) so the done state can list one update per child. Called before onFinished. */
  onSent?: (sent: { studentId: string; name: string }[], meta?: { date: string }) => void;
  /** v4 delivery pill: ids of children whose family is linked. Omitted when the family list could not be read (no pill is shown, nothing is guessed). */
  linkedIds?: ReadonlySet<string>;
}) {
  const [rc] = useState<ReviewClient>(() => client ?? defaultReviewClient());
  const [items, setItems] = useState<ReviewItem[]>(() => draft.items.map(i => ({ id: i.id, studentId: i.studentId, text: i.text, scope: i.scope, flag: i.flag, decision: isSafetyFlag(i.flag) ? 'skip' as const : (i.studentId || i.scope === 'batch') ? 'approve' as const : null })));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<Record<string, string>>({});
  const [date, setDate] = useState(() => feedbackDate());
  const dateError = feedbackDateProblem(date);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const nameOf = (id: string | null) => students.find(s => s.id === id)?.name;
  const patch = (id: string, p: Partial<ReviewItem>) => setItems(list => list.map(i => i.id === id ? { ...i, ...p } : i));
  const refusalOf = (i: ReviewItem) => i.decision === 'approve' ? otherChildRefusal(i, students) : null;
  const ready = items.length > 0 && items.some(i => i.decision === 'approve') && items.every(i => i.decision === 'skip' || (i.decision === 'approve' && !isSafetyFlag(i.flag) && (!!i.studentId || i.scope === 'batch') && !!i.text.trim()));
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
  const send = () => run(async () => {
    await approveVoiceDraft({ academy: draft.academyId, batch: draft.batchId, draftId: draft.draftId, items, batchStudents: students, now: stampForDate(date.trim()) }, rc);
    onSent?.(items.filter(i => i.decision === 'approve' && i.scope !== 'batch' && i.studentId).map(i => ({ studentId: i.studentId as string, name: nameOf(i.studentId) ?? '' })), { date: date.trim() });
    onFinished('sent');
  }, 'Could not send. Try again.');
  // v4 "Send to": group note (no names), a child, or discard. The chips below stay as the quick way to pick a child.
  const assign = (item: ReviewItem) => {
    const to = target[item.id] ?? 'batch';
    if (to === 'discard') patch(item.id, { decision: 'skip' });
    else if (to === 'batch') patch(item.id, { scope: 'batch', studentId: null, decision: 'approve' });
    else patch(item.id, { studentId: to, decision: 'approve', assign: true });
  };
  const pill = (id: string | null) => !id || !linkedIds ? null : linkedIds.has(id)
    ? <Text style={[s.pill, s.pillOk]}>In their Parent Plus inbox</Text> : <Text style={[s.pill, s.pillHeld]}>Held until they connect</Text>;
  const mentioned = new Set(items.filter(i => i.studentId).map(i => i.studentId));
  const missing = students.filter(st => !mentioned.has(st.id));
  const hasGroup = items.some(i => i.scope === 'batch');
  const discard = () => run(async () => { await discardVoiceNote(draft.noteId, rc); onFinished('discarded'); }, 'Could not discard the recording. Try again.');

  const card = (item: ReviewItem, n: number) => {
    const batchNote = item.scope === 'batch'; const safety = isSafetyFlag(item.flag); const wording = !!item.flag && !safety;
    const name = nameOf(item.studentId); const label = batchNote ? 'Whole class note' : name ?? `Unassigned note ${n + 1}`;
    const needs = unassigned.includes(item); const skipped = item.decision === 'skip';
    return <View key={item.id} style={[s.card, skipped && s.off]}>
      <View style={s.head}>
        <Text style={s.cardTitle}>{batchNote ? 'No child names' : name ?? 'Which child is this for?'}</Text>
        {!batchNote && !needs && pill(item.studentId)}
        {!safety && <Pressable accessibilityRole="button" accessibilityLabel={skipped ? `Include ${label}` : `Skip ${label}`} disabled={busy} onPress={() => patch(item.id, { decision: skipped ? (item.studentId ? 'approve' : null) : 'skip' })} style={s.skipPill}>
        <Text style={s.skipText}>{skipped ? 'Include' : 'Skip'}</Text>
      </Pressable>}
      </View>
      {batchNote && <Text style={s.hint}>Whole class: goes to every family in this class, with no child's name. Edit it if you like.</Text>}
      {needs && <Text style={s.hint}>{reasonFor(item.text)}</Text>}
      {safety && <Text accessibilityRole="alert" style={s.hint}>Safety note for you. It is not sent to parents. Follow up yourself, then skip it here.</Text>}
      {wording && <Text style={s.hint}>Check the wording before sending: it may sound like a label or a ranking.</Text>}
      {needs && <>
        <SelectField label="Send to" value={target[item.id] ?? 'batch'} disabled={busy} onChange={v => setTarget(t => ({ ...t, [item.id]: v }))}
          options={[{ value: 'batch', label: 'Group note (no names)' }, ...students.map(st => ({ value: st.id, label: st.name })), { value: 'discard', label: 'Discard' }]} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Assign selection for note ${n + 1}`} disabled={busy} onPress={() => assign(item)} style={s.assign}><Text style={s.buttonText}>Assign</Text></Pressable>
        <View style={s.row}>{students.map(st => <Pressable key={st.id} accessibilityRole="button" accessibilityLabel={`Assign note ${n + 1} to ${st.name}`} disabled={busy} onPress={() => patch(item.id, { studentId: st.id, decision: 'approve', assign: true })} style={s.chip}><Text style={s.chipText}>{st.name}</Text></Pressable>)}</View>
      </>}
      {skipped && !needs && !batchNote && <Text style={s.hint}>Skipped. Nothing sent for this child.</Text>}
      {!!name && <Text style={s.fieldLabel}>{`Note for ${name}’s family`}</Text>}
      <TextInput accessibilityLabel={`Note for ${label}`} multiline editable={!busy && !skipped && !safety} maxLength={10000} value={item.text} onChangeText={text => patch(item.id, { text })} style={s.input} />
      {!!refusalOf(item) && refusalOf(item) !== message && <Text accessibilityRole="alert" style={s.hint}>{refusalOf(item)}</Text>}
      {item.decision === null && !needs && <Text style={s.hint}>Choose a child or skip this note.</Text>}
    </View>;
  };
  const indexed = items.map((item, n) => ({ item, n }));
  const needsCards = indexed.filter(x => unassigned.includes(x.item));
  const childCards = indexed.filter(x => !unassigned.includes(x.item) && x.item.scope !== 'batch');
  const groupCards = indexed.filter(x => x.item.scope === 'batch');
  return <View style={s.box}>
    <Text style={s.body}>Review your voice note</Text>
    <Text style={s.body}>Each child's note goes only to that child's parent, inside Parent Plus. Nothing is sent by WhatsApp.</Text>
    {!!needsCards.length && <Text accessibilityRole="header" style={s.title}>Needs assigning ({unassignedCount})</Text>}
    {needsCards.map(x => card(x.item, x.n))}
    {!!childCards.length && <Text accessibilityRole="header" style={s.title}>Notes by child</Text>}
    {childCards.map(x => card(x.item, x.n))}
    <Text accessibilityRole="header" style={s.title}>Group note</Text>
    {groupCards.map(x => card(x.item, x.n))}
    {!hasGroup && <View style={s.card}><View style={s.head}><Text style={s.cardTitle}>No child names</Text></View><Text style={s.hint}>No group note in this recording.</Text></View>}
    {!!missing.length && <>
      <Text accessibilityRole="header" style={s.title}>Not mentioned today</Text>
      <View style={s.row}>{missing.map(st => <Text key={st.id} style={s.mention}>{st.name}</Text>)}</View>
    </>}
    {!items.length && <Text style={s.body}>No notes were found in this recording.</Text>}
    {!!items.length && !sending && items.every(i => i.decision === 'skip') && <Text style={s.hint}>{shipped('review.nothing-to-send')}</Text>}
    {unassignedCount > 0 && <Text style={s.hint}>Assign or discard {unassignedCount} unassigned {unassignedCount === 1 ? 'item' : 'items'} first.</Text>}
    <Text style={s.fieldLabel}>Date</Text>
    <TextInput accessibilityLabel="Feedback date" value={date} editable={!busy} maxLength={10} autoCorrect={false} onChangeText={setDate} style={s.input} />
    {!!dateError && <Text accessibilityRole="alert" style={s.hint}>{dateError}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Send to parents" disabled={!ready || busy || !!dateError} onPress={() => { void send(); }} style={[s.button, (!ready || busy || !!dateError) && s.off]}>
      <Text style={s.buttonText}>{busy ? 'Working…' : 'Approve and send in app'}</Text>
    </Pressable>
    {sending > 0 && !busy && <Text style={s.hint}>{`Send ${sending} ${sending === 1 ? 'note' : 'notes'} to parents when you approve.`}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Discard recording and draft" disabled={busy} onPress={() => { void discard(); }} style={s.link}><Text style={s.linkText}>Discard all</Text></Pressable>
    <Text style={s.hint}>Approving sends one update per child, inside Parent Plus only. Parents see only their own child. Audio is deleted.</Text>
    {!!message && <Text accessibilityRole="alert" style={s.hint}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 12 }, title: { color: c.white, fontSize: 15, fontWeight: '800' }, body: { color: c.muted, fontSize: 13, lineHeight: 20 }, hint: { color: c.muted, fontSize: 13, lineHeight: 20 },
  card: { gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.muted }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, chipText: { color: c.black, fontWeight: '700', fontSize: 13 },
  input: { minHeight: 80, borderRadius: 12, padding: 10, color: c.white, borderWidth: 1, borderColor: c.muted, textAlignVertical: 'top' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, cardTitle: { color: c.white, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  pill: { fontSize: 11.5, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 11, overflow: 'hidden' }, pillOk: { color: c.black, backgroundColor: '#9fe6b8' }, pillHeld: { color: c.black, backgroundColor: '#f2d27a' },
  skipPill: { minHeight: 36, minWidth: 44, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: c.muted, alignItems: 'center', justifyContent: 'center' }, skipText: { color: c.white, fontSize: 13, fontWeight: '700' }, fieldLabel: { color: c.white, fontSize: 12, fontWeight: '700' },
  assign: { minHeight: 44, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, mention: { color: c.muted, fontSize: 13, borderWidth: 1, borderColor: c.muted, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  button: { minHeight: 48, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 14, color: c.black, fontWeight: '800' }, link: { minHeight: 44, justifyContent: 'center' }, linkText: { color: c.white, fontSize: 13, textDecorationLine: 'underline' }, off: { opacity: 0.5 },
});
