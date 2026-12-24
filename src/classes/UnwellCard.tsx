import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { sayWhyNot } from '../shared/nameAnswers';
import { notifyFamilies } from '../today/pushNotify';
import { loadClasses } from './service';
import { noticeKey, unwellPlan, type UnwellPlan } from './unwell';
import { localParts, type ClassContext, type ClassSession } from './model';
import type { Notice } from './scheduleNotice';

// S-33 / S-34, prototype v4 view `unwell` (P70). "I cannot teach today": the classes left today are listed; "Cancel today’s classes" cancels them all with
// ONE server call (cancel_classes_for_day, all or nothing, neutral reason) and sends NOTHING. Then "Send each notice yourself.": one in-app notice per
// batch, sent only when the coach taps, and each class of that batch is recorded as told (mark_class_notice_sent) only after its notice went out.
// No health reason is ever asked for or sent. Today only (no other date), like the prototype.
type ToTell = Notice & { sessions: string[]; name: string; state: 'unsent' | 'sending' | 'sent' | 'failed' };
export function UnwellCard({ academy, today, onChanged }: { academy: Pick<Academy, 'id' | 'timezone'>; today: string; onChanged?: () => void }) {
  const [open, setOpen] = useState(false), [ctx, setCtx] = useState<ClassContext | null>(null), [plan, setPlan] = useState<UnwellPlan | null>(null);
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [tell, setTell] = useState<ToTell[] | null>(null), lock = useRef(false);
  const names = (x: ClassContext) => Object.fromEntries(x.batches.map(b => [b.id, b.name]));
  async function run(work: () => Promise<void>) { if (lock.current) return; lock.current = true; setBusy(true); try { await work(); } finally { lock.current = false; setBusy(false); } }
  const start = () => { setOpen(true); void run(async () => {
    setMessage(''); setPlan(null);
    try { const x = await loadClasses(academy.id, today, academy.timezone); setCtx(x); const p = unwellPlan(x.sessions, today, names(x), academy.timezone, new Date(), '', x.students); setPlan(p); if (!p.sessions.length) setMessage(p.empty); }
    catch { setMessage('Your classes could not load, so nothing was changed. Try again.'); }
  }); };
  const confirm = () => void run(async () => {
    if (!plan || !ctx || !plan.sessions.length) return; let count = 0;
    try { const r = await supabase!.rpc('cancel_classes_for_day', { target_academy: academy.id, day: today }); if (r.error) throw r.error; count = Number(r.data ?? 0); }
    catch { onChanged?.(); setMessage('No class was cancelled and no family was told. Try again.'); return; }
    onChanged?.();
    if (!count) { setPlan(null); setMessage('No class was cancelled: none was left to cancel today. No family was told.'); return; }
    const before = new Set(ctx.sessions.filter(x => x.status === 'cancelled').map(x => x.id)); let batchNames = names(ctx), cancelled: ClassSession[] = [];
    try { const after = await loadClasses(academy.id, today, academy.timezone); batchNames = { ...batchNames, ...names(after) };
      cancelled = after.sessions.filter(x => x.status === 'cancelled' && !before.has(x.id) && localParts(x.starts_at, academy.timezone).date === today); } catch { /* fall back to the listed classes */ }
    if (!cancelled.length) cancelled = plan.sessions;
    const check = cancelled.length !== count ? ' Open Schedule to check which classes were cancelled.' : '';
    const notices = unwellPlan(cancelled.map(x => ({ ...x, status: 'scheduled' as const, attendance_revision: 0 })), today, batchNames, academy.timezone, new Date(0), '', ctx.students).notices;
    setTell(notices.map(n => ({ ...n, name: batchNames[n.batchId] ?? 'the class', sessions: cancelled.filter(x => x.batch_id === n.batchId).map(x => x.id), state: 'unsent' })));
    setPlan(null); const n = cancelled.length;
    setMessage(`${n} ${n === 1 ? 'class' : 'classes'} cancelled. No family has been told yet.${check}`);
  });
  const setState = (batchId: string, state: ToTell['state']) => setTell(list => list?.map(t => t.batchId === batchId ? { ...t, state } : t) ?? null);
  const send = (t: ToTell) => void run(async () => {
    setState(t.batchId, 'sending');
    try {
      const r = await supabase!.rpc('send_batch_announcement', { target_batch: t.batchId, message: t.message, key_in: noticeKey(t.batchId, today, t.message) }); if (r.error) throw r.error;
      const row = Array.isArray(r.data) ? r.data[0] as { duplicate?: boolean } | undefined : undefined; if (row?.duplicate !== true) void notifyFamilies(t.batchId, t.message);
    } catch (e) { setState(t.batchId, 'failed'); const why = await sayWhyNot(supabase as never, e, { batch: t.batchId, student: null }, t.message); if (why) setMessage(`${why} Tell these families in your own words with an announcement.`); return; }
    for (const id of t.sessions) { try { await supabase!.rpc('mark_class_notice_sent', { target_session: id }); } catch { /* the family was told; the record can lag */ } }
    setState(t.batchId, 'sent');
  });
  if (!open) return <View testID="unwell-card" style={s.card}><Pressable accessibilityRole="button" accessibilityLabel="I cannot teach today" onPress={start} style={s.secondary}><Text style={s.secondaryLabel}>I cannot teach today</Text></Pressable></View>;
  if (tell) return <View testID="unwell-card" style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Today is cancelled</Text>
    <Text style={s.body}>Send each notice yourself.</Text>
    {!!message && <Text testID="unwell-message" style={s.body}>{message}</Text>}
    {tell.map(t => <View key={t.batchId} style={s.preview}>
      <Text style={s.strong}>{t.name}</Text><Text style={s.body}>“{t.message}”</Text>
      {t.state === 'sent' ? <Text style={s.ok}>Sent in Parent Plus.</Text> : <>
        {t.state === 'failed' && <Text accessibilityRole="alert" style={s.error}>Could not send. Nothing was marked as sent.</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={`Send notice to ${t.name} families`} disabled={busy} onPress={() => send(t)} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>{t.state === 'failed' ? 'Try sending again' : `Send notice to ${t.name} families`}</Text></Pressable>
      </>}
    </View>)}
  </View>;
  return <View testID="unwell-card" style={s.card}>
    <Text accessibilityRole="header" style={s.title}>I cannot teach today</Text>
    <Text style={s.body}>One action for every class left today. No reason about your health is shared.</Text>
    {!plan && !message && <Text style={s.body}>Loading today’s classes…</Text>}
    {plan && plan.sessions.length > 0 && <View testID="unwell-preview" style={s.preview}>
      {plan.sessions.map(x => <Text key={x.id} style={s.body}>{localParts(x.starts_at, academy.timezone).time} {ctx ? names(ctx)[x.batch_id] ?? 'Class' : 'Class'}</Text>)}
      <Text style={s.strong}>{plan.sessions.length} {plan.sessions.length === 1 ? 'class' : 'classes'} will be cancelled. No message goes out until you send it.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel today’s classes" disabled={busy} onPress={confirm} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Cancel today’s classes</Text></Pressable></View>}
    {!!message && <Text testID="unwell-message" style={s.body}>{message}</Text>}
    {!plan && !!message && !busy && <Pressable accessibilityRole="button" accessibilityLabel="Check again" onPress={start} style={s.secondary}><Text style={s.secondaryLabel}>Check again</Text></Pressable>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 },
  strong: { color: c.text, fontWeight: '700' }, body: { color: c.text, fontSize: 13.5, lineHeight: 19 }, ok: { color: c.text, fontWeight: '700' }, error: { color: c.rose, fontSize: 13 },
  preview: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.outline }, button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }, disabled: { opacity: 0.5 },
  buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black }, secondary: { borderWidth: 1, borderColor: c.outline, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }, secondaryLabel: { color: c.text, fontWeight: '600' } });
