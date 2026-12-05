import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { notifyFamilies } from '../today/pushNotify';
import { loadClasses } from './service';
import { UNWELL_NOTE_LIMIT, noticeKey, unwellPlan, type UnwellPlan } from './unwell';
import { localParts, type ClassContext, type ClassSession } from './model';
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
  // Classes each batch notice is about. A class is recorded as told (mark_class_notice_sent) only after its family notice went out, also on a retry.
  const pending = useRef(new Map<string, string[]>());
  async function markTold(batchId: string) {
    for (const id of pending.current.get(batchId) ?? []) { try { await supabase!.rpc('mark_class_notice_sent', { target_session: id }); } catch { /* families were told; the record can lag */ } }
    pending.current.delete(batchId);
  }
  async function send(list: Notice[], keep: Notice[] = []) {
    const bad: Notice[] = [];
    for (const n of list) { try { const r = await supabase!.rpc('send_batch_announcement', { target_batch: n.batchId, message: n.message, key_in: noticeKey(n.batchId, date, n.message) }); if (r.error) throw r.error; const row = Array.isArray(r.data) ? r.data[0] as { duplicate?: boolean } | undefined : undefined; if (row?.duplicate !== true) void notifyFamilies(n.batchId, n.message); await markTold(n.batchId); } catch { bad.push(n); } }
    setFailed([...keep, ...bad]); return [...keep, ...bad];
  }
  // S-33: one server call cancels every class still left on the day, all or nothing. Families are then told about exactly the classes the server cancelled.
  const confirm = () => void run(async () => {
    if (!plan || !ctx) return; let count = 0;
    try { const r = await supabase!.rpc('cancel_classes_for_day', { target_academy: academy.id, day: date }); if (r.error) throw r.error; count = Number(r.data ?? 0); }
    catch { onChanged?.(); setMessage('No class was cancelled and no family was told. Review again and retry.'); return; }
    onChanged?.();
    if (!count) { setPlan(null); setMessage('No class was cancelled: none was left to cancel on this day. No family was told.'); return; }
    const before = new Set(ctx.sessions.filter(x => x.status === 'cancelled').map(x => x.id)); let batchNames = names(ctx), cancelled: ClassSession[] = [], check = '';
    try { const after = await loadClasses(academy.id, date, academy.timezone); batchNames = { ...batchNames, ...names(after) };
      cancelled = after.sessions.filter(x => x.status === 'cancelled' && !before.has(x.id) && localParts(x.starts_at, academy.timezone).date === date); } catch { /* fall back to the reviewed preview */ }
    if (!cancelled.length) cancelled = plan.sessions;
    if (cancelled.length !== count) check = ' Open Schedule to check which classes were cancelled.';
    const told = unwellPlan(cancelled.map(x => ({ ...x, status: 'scheduled' as const, attendance_revision: 0 })), date, batchNames, academy.timezone, new Date(0), note).notices;
    for (const x of cancelled) pending.current.set(x.batch_id, [...(pending.current.get(x.batch_id) ?? []), x.id]);
    const bad = await send(told, failed); setPlan(null); const n = cancelled.length, cls = `${n} ${n === 1 ? 'class' : 'classes'} cancelled`;
    setMessage((bad.length ? `${cls}. ${bad.length} family ${bad.length === 1 ? 'notice' : 'notices'} could not be sent. Use Retry.` : `${cls} and every affected family was notified.`) + check);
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
