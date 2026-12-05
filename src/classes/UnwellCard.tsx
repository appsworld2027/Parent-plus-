import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { notifyFamilies } from '../today/pushNotify';
import { cancelClass, loadClasses } from './service';
import { UNWELL_NOTE_LIMIT, noticeKey, unwellPlan, type UnwellPlan } from './unwell';
import type { ClassContext } from './model';
import type { Notice } from './scheduleNotice';

// Coach-unwell flow (UN-01..06): pick a date, review exactly what families will be told, then cancel and notify through the existing paths.
export function UnwellCard({ academy, today, onChanged }: { academy: Pick<Academy, 'id' | 'timezone'>; today: string; onChanged?: () => void }) {
  const [date, setDate] = useState(today), [note, setNote] = useState(''), [ctx, setCtx] = useState<ClassContext | null>(null), [plan, setPlan] = useState<UnwellPlan | null>(null);
  const [message, setMessage] = useState(''), [failed, setFailed] = useState<Notice[]>([]), [busy, setBusy] = useState(false), lock = useRef(false), [open, setOpen] = useState(false);
  const names = (x: ClassContext) => Object.fromEntries(x.batches.map(b => [b.id, b.name]));
  async function run(work: () => Promise<void>) { if (lock.current) return; lock.current = true; setBusy(true); try { await work(); } finally { lock.current = false; setBusy(false); } }
  const review = () => void run(async () => {
    setMessage('');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setMessage('Enter the date as YYYY-MM-DD.'); setPlan(null); return; }
    try { const x = await loadClasses(academy.id, date, academy.timezone); setCtx(x); const p = unwellPlan(x.sessions, date, names(x), academy.timezone, new Date(), note); setPlan(p); if (!p.sessions.length) setMessage(p.empty); }
    catch { setPlan(null); setMessage('Your classes could not load, so nothing was changed. Try again.'); }
  });
  async function send(list: Notice[], keep: Notice[] = []) {
    const bad: Notice[] = [];
    for (const n of list) { try { const r = await supabase!.rpc('send_batch_announcement', { target_batch: n.batchId, message: n.message, key_in: noticeKey(n.batchId, date, n.message) }); if (r.error) throw r.error; const row = Array.isArray(r.data) ? r.data[0] as { duplicate?: boolean } | undefined : undefined; if (row?.duplicate !== true) void notifyFamilies(n.batchId, n.message); } catch { bad.push(n); } }
    setFailed([...keep, ...bad]); return [...keep, ...bad];
  }
  const confirm = () => void run(async () => {
    if (!plan || !ctx) return; const done: string[] = [];
    try { for (const s of plan.sessions) { await cancelClass(s.id, 'Coach unavailable'); done.push(s.id); } }
    catch {
      onChanged?.();
      if (!done.length) { setMessage('No class was cancelled and no family was told. Review again and retry.'); return; }
      const cancelled = plan.sessions.filter(s => done.includes(s.id)), told = unwellPlan(cancelled, date, names(ctx), academy.timezone, new Date(), note).notices, bad = await send(told, failed);
      setPlan(null); setMessage(`${done.length} of ${plan.sessions.length} classes were cancelled; families of those ${bad.length ? 'could not all be told. Use Retry notices.' : 'were told.'} The rest were not cancelled: review again to retry.`); return;
    }
    onChanged?.(); const bad = await send(plan.notices, failed); setPlan(null);
    setMessage(bad.length ? `${plan.sessions.length} classes cancelled. ${bad.length} family ${bad.length === 1 ? 'notice' : 'notices'} could not be sent. Use Retry.` : `${plan.sessions.length} ${plan.sessions.length === 1 ? 'class' : 'classes'} cancelled and every affected family was notified.`);
  });
  const retry = () => void run(async () => { const bad = await send(failed); setMessage(bad.length ? `${bad.length} notices still could not be sent.` : 'Every affected family was notified.'); });
  if (!open) return <View style={s.card}><Pressable accessibilityRole="button" accessibilityLabel="I am unwell" onPress={() => setOpen(true)} style={s.secondary}><Text style={s.secondaryLabel}>I am unwell: cancel a day and tell families</Text></Pressable></View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>I am unwell</Text>
    <Text style={s.label}>Date (YYYY-MM-DD)</Text><TextInput accessibilityLabel="Unwell date" value={date} onChangeText={v => { setDate(v); setPlan(null); setMessage(''); }} style={s.input} />
    <Text style={s.label}>Short note for families (optional, {UNWELL_NOTE_LIMIT} characters). Do not include health details; they are never sent.</Text><TextInput accessibilityLabel="Note for families" value={note} maxLength={UNWELL_NOTE_LIMIT} onChangeText={v => { setNote(v); setPlan(null); setMessage(''); }} style={s.input} />
    <Pressable accessibilityRole="button" accessibilityLabel="Review classes and notices" disabled={busy} onPress={review} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Review classes and notices</Text></Pressable>
    {plan && plan.sessions.length > 0 && <View testID="unwell-preview" style={s.preview}><Text style={s.strong}>{plan.sessions.length} {plan.sessions.length === 1 ? 'class' : 'classes'} will be cancelled. Families will receive:</Text>
      {plan.notices.map(n => <Text key={n.batchId} style={s.body}>• {n.message}</Text>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel classes and notify families" disabled={busy} onPress={confirm} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Cancel classes and notify families</Text></Pressable></View>}
    {failed.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Retry notices" disabled={busy} onPress={retry} style={s.secondary}><Text style={s.secondaryLabel}>Retry notices</Text></Pressable>}
    {!!message && <Text testID="unwell-message" style={s.body}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 },
  label: { fontSize: 12.5, color: c.muted, fontWeight: '600' }, strong: { color: c.text, fontWeight: '700' }, body: { color: c.text, fontSize: 13.5, lineHeight: 19 },
  input: { backgroundColor: c.raised, borderRadius: 12, borderWidth: 1, borderColor: c.outline, color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  preview: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.outline }, button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }, disabled: { opacity: 0.5 },
  buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black }, secondary: { borderWidth: 1, borderColor: c.outline, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }, secondaryLabel: { color: c.text, fontWeight: '600' } });
