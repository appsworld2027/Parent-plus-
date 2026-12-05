import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { notifyFamilies } from '../today/pushNotify';
import { cancelClass, loadClasses, markNoticeSent } from './service';
import { UNWELL_DONE } from './cancelNotice';
import { UNWELL_NOTE_LIMIT, noticeKey, unwellPlan, type UnwellPlan } from './unwell';
import type { ClassContext } from './model';
import type { Notice } from './scheduleNotice';

// Coach-unwell flow (UN-01..06, S-33 v4): "I cannot teach today" reviews today at once; "I am unwell" picks a date. Review shows exactly what families
// would be told; cancelling sends NOTHING. Each notice then waits for the coach to send it (in the app only, once per key), and its classes flip to "sent".
type Held = Notice & { sessions: string[] };
export function UnwellCard({ academy, today, onChanged }: { academy: Pick<Academy, 'id' | 'timezone'>; today: string; onChanged?: () => void }) {
  const [date, setDate] = useState(today), [note, setNote] = useState(''), [ctx, setCtx] = useState<ClassContext | null>(null), [plan, setPlan] = useState<UnwellPlan | null>(null);
  const [message, setMessage] = useState(''), [held, setHeld] = useState<Held[]>([]), [sendNote, setSendNote] = useState(''), [busy, setBusy] = useState(false), lock = useRef(false), [open, setOpen] = useState(false);
  const names = (x: ClassContext) => Object.fromEntries(x.batches.map(b => [b.id, b.name]));
  async function run(work: () => Promise<void>) { if (lock.current) return; lock.current = true; setBusy(true); try { await work(); } finally { lock.current = false; setBusy(false); } }
  const review = (d = date) => void run(async () => {
    setMessage(''); setSendNote('');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { setMessage('Enter the date as YYYY-MM-DD.'); setPlan(null); return; }
    try { const x = await loadClasses(academy.id, d, academy.timezone); setCtx(x); const p = unwellPlan(x.sessions, d, names(x), academy.timezone, new Date(), note); setPlan(p); if (!p.sessions.length) setMessage(p.empty); }
    catch { setPlan(null); setMessage('Your classes could not load, so nothing was changed. Try again.'); }
  });
  // Holds the notices of the classes that were cancelled (merging with earlier held ones, one per batch and message).
  const hold = (plan: UnwellPlan, cancelled: string[]) => {
    const picked = plan.sessions.filter(x => cancelled.includes(x.id)), out = ctx ? unwellPlan(picked, date, names(ctx), academy.timezone, new Date(0), note).notices : [];
    setHeld(prev => { const next = [...prev]; for (const n of out) { const ids = picked.filter(x => x.batch_id === n.batchId).map(x => x.id), at = next.findIndex(h => h.batchId === n.batchId && h.message === n.message); if (at >= 0) next[at] = { ...next[at], sessions: [...new Set([...next[at].sessions, ...ids])] }; else next.push({ ...n, sessions: ids }); } return next; });
  };
  const confirm = () => void run(async () => {
    if (!plan || !ctx) return; const done: string[] = [];
    try { for (const x of plan.sessions) { await cancelClass(x.id, 'Coach unavailable'); done.push(x.id); } }
    catch {
      onChanged?.();
      if (!done.length) { setMessage('No class was cancelled and no family was told. Review again and retry.'); return; }
      hold(plan, done); setPlan(null); setMessage(`${done.length} of ${plan.sessions.length} classes were cancelled. No message went out: send each notice yourself below. The rest were not cancelled: review again to retry.`); return;
    }
    onChanged?.(); hold(plan, done); setPlan(null); setMessage(UNWELL_DONE(done.length));
  });
  // One notice, sent once: the same key on a retry returns the earlier announcement and sends no second push.
  const sendOne = (h: Held) => void run(async () => {
    setSendNote('');
    try {
      const r = await supabase!.rpc('send_batch_announcement', { target_batch: h.batchId, message: h.message, key_in: noticeKey(h.batchId, date, h.message) }); if (r.error) throw r.error;
      const row = Array.isArray(r.data) ? r.data[0] as { duplicate?: boolean } | undefined : undefined; if (row?.duplicate !== true) void notifyFamilies(h.batchId, h.message);
    } catch { setSendNote('That notice could not be sent, so those families have not been told. Tap Send again.'); return; }
    for (const id of h.sessions) await markNoticeSent(id);
    setHeld(prev => prev.filter(x => x !== h)); setSendNote('In-app notice queued once for connected guardians. Families who are not connected still need to be told by you.');
  });
  const batchName = (id: string) => ctx?.batches.find(b => b.id === id)?.name ?? 'this class';
  if (!open) return <View style={s.card}>
    <Pressable accessibilityRole="button" accessibilityLabel="I cannot teach today" onPress={() => { setOpen(true); setDate(today); review(today); }} style={s.button}><Text style={s.buttonLabel}>I cannot teach today</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="I am unwell" onPress={() => setOpen(true)} style={s.secondary}><Text style={s.secondaryLabel}>I am unwell: cancel another day</Text></Pressable></View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>I cannot teach today</Text>
    <Text style={s.body}>One action for every class left on the day. No reason about your health is shared, and no message goes out until you send it.</Text>
    <Text style={s.label}>Date (YYYY-MM-DD)</Text><TextInput accessibilityLabel="Unwell date" value={date} onChangeText={v => { setDate(v); setPlan(null); setMessage(''); }} style={s.input} />
    <Text style={s.label}>Short note for families (optional, {UNWELL_NOTE_LIMIT} characters). Do not include health details; they are never sent.</Text><TextInput accessibilityLabel="Note for families" value={note} maxLength={UNWELL_NOTE_LIMIT} onChangeText={v => { setNote(v); setPlan(null); setMessage(''); }} style={s.input} />
    <Pressable accessibilityRole="button" accessibilityLabel="Review classes and notices" disabled={busy} onPress={() => review()} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Review classes and notices</Text></Pressable>
    {plan && plan.sessions.length > 0 && <View testID="unwell-preview" style={s.preview}><Text style={s.strong}>{plan.sessions.length} {plan.sessions.length === 1 ? 'class' : 'classes'} will be cancelled. Families will receive:</Text>
      {plan.notices.map(n => <Text key={n.batchId} style={s.body}>• {n.message}</Text>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel classes and notify families yourself" disabled={busy} onPress={confirm} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Cancel classes and notify families yourself</Text></Pressable></View>}
    {!!message && <Text testID="unwell-message" style={s.body}>{message}</Text>}
    {held.map(h => <View key={`${h.batchId}|${h.message}`} testID="unwell-held" style={s.preview}><Text style={s.strong}>Families of {batchName(h.batchId)} have not been told.</Text><Text style={s.body}>“{h.message}”</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Send notice to families of ${batchName(h.batchId)}`} disabled={busy} onPress={() => sendOne(h)} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Send notice to families of {batchName(h.batchId)}</Text></Pressable></View>)}
    {!!sendNote && <Text testID="unwell-send-note" style={s.body}>{sendNote}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 },
  label: { fontSize: 12.5, color: c.muted, fontWeight: '600' }, strong: { color: c.text, fontWeight: '700' }, body: { color: c.text, fontSize: 13.5, lineHeight: 19 },
  input: { backgroundColor: c.raised, borderRadius: 12, borderWidth: 1, borderColor: c.outline, color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  preview: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.outline }, button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }, disabled: { opacity: 0.5 },
  buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black }, secondary: { borderWidth: 1, borderColor: c.outline, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }, secondaryLabel: { color: c.text, fontWeight: '600' } });
