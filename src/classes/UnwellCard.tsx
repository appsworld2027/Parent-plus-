import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { Academy } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { sayWhyNot, tooMany } from '../shared/nameAnswers';
import { refusalOf } from '../v6/outbox/outbox';
import { loadClasses } from './service';
import { noticeKey, unwellPlan, type UnwellPlan } from './unwell';
import { localParts, type ClassContext, type ClassSession } from './model';
import type { Notice } from './scheduleNotice';
import { NOBODY, tellChange } from './tell';

// S-33 / S-34, prototype v4 view `unwell` (P70). "I cannot teach today": the classes left today are listed; "Cancel today’s classes" cancels them all with
// ONE server call (cancel_classes_for_day, all or nothing, neutral reason) and sends NOTHING. Then "Send each notice yourself.": one in-app notice per
// batch, sent only when the coach taps, and each class of that batch is recorded as told in the same step (tell.ts).
// No health reason is ever asked for or sent. Today only (no other date), like the prototype.
type ToTell = Notice & { key: string; sessions: ClassSession[]; name: string; state: 'unsent' | 'sending' | 'sent' | 'nobody' | 'failed' | 'unsure' };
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
    if (!plan || !ctx || !plan.sessions.length) return; let count: number | null = null;
    try { const r = await supabase!.rpc('cancel_classes_for_day', { target_academy: academy.id, day: today }); if (r.error) throw r.error; count = Number(r.data ?? 0); }
    catch (e) { if (refusalOf(e)) { onChanged?.(); setMessage('No class was cancelled and no family was told. Try again.'); return; } } // no answer is no "no": the classes themselves are read (QA-DEF-13787)
    onChanged?.();
    const before = new Set(ctx.sessions.filter(x => x.status === 'cancelled').map(x => x.id)); let batchNames = names(ctx), cancelled: ClassSession[] = [], known = false;
    try { const after = await loadClasses(academy.id, today, academy.timezone); batchNames = { ...batchNames, ...names(after) }; known = true;
      cancelled = after.sessions.filter(x => x.status === 'cancelled' && !before.has(x.id) && x.notice_state !== 'sent' && localParts(x.starts_at, academy.timezone).date === today); } catch { /* fall back to the listed classes */ }
    if (!cancelled.length && !count) {
      if (!known) { setMessage('We cannot see yet whether your classes were cancelled. No family has been told. Check your connection and press again.'); return; }
      if (count === null) { setMessage('No class was cancelled and no family was told. Try again.'); return; }
      setPlan(null); setMessage('No class was cancelled: none was left to cancel today. No family was told.'); return;
    }
    if (!cancelled.length) cancelled = plan.sessions;
    const check = count && cancelled.length !== count ? ' Open Schedule to check which classes were cancelled.' : '', pressed = Date.now();
    const notices = unwellPlan(cancelled.map(x => ({ ...x, status: 'scheduled' as const, attendance_revision: 0 })), today, batchNames, academy.timezone, new Date(0), '', ctx.students).notices;
    // The key belongs to this press: cancelled, back on and cancelled again the same day is a new message (QA-DEF-13782).
    setTell(notices.map(n => { const sessions = cancelled.filter(x => x.batch_id === n.batchId).map(x => ({ ...x, status: 'cancelled' as const })); return { ...n, key: noticeKey(n.batchId, `${sessions.map(x => x.id).join()}|${pressed}`, n.message), name: batchNames[n.batchId] ?? 'the class', sessions, state: 'unsent' }; }));
    setPlan(null); const n = cancelled.length;
    setMessage(`${n} ${n === 1 ? 'class' : 'classes'} cancelled. No family has been told yet.${check}`);
  });
  const setState = (batchId: string, state: ToTell['state']) => setTell(list => list?.map(t => t.batchId === batchId ? { ...t, state } : t) ?? null);
  const send = (t: ToTell) => void run(async () => {
    setState(t.batchId, 'sending');
    try { setState(t.batchId, (await tellChange(t.batchId, t.sessions, t.message, t.key)) === 0 ? 'nobody' : 'sent'); }
    catch (e) { setState(t.batchId, refusalOf(e) ? 'failed' : 'unsure'); const why = await sayWhyNot(supabase as never, e, { batch: t.batchId, student: null }, t.message); if (why) setMessage(tooMany(e) ? why : `${why} Tell these families in your own words with an announcement.`); }
  });
  if (!open) return <View testID="unwell-card" style={s.card}><Pressable accessibilityRole="button" accessibilityLabel="I cannot teach today" onPress={start} style={s.secondary}><Text style={s.secondaryLabel}>I cannot teach today</Text></Pressable></View>;
  if (tell) return <View testID="unwell-card" style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Today is cancelled</Text>
    <Text style={s.body}>Send each notice yourself.</Text>
    {!!message && <Text testID="unwell-message" style={s.body}>{message}</Text>}
    {tell.map(t => <View key={t.batchId} style={s.preview}>
      <Text style={s.strong}>{t.name}</Text><Text style={s.body}>“{t.message}”</Text>
      {t.state === 'sent' ? <Text style={s.ok}>Sent in Parent Plus.</Text> : t.state === 'nobody' ? <Text accessibilityRole="alert" style={s.error}>{NOBODY}</Text> : <>
        {t.state === 'unsure' && <Text accessibilityRole="alert" style={s.error}>We cannot see yet whether these families have been told. Try again: it is not sent twice.</Text>}
        {t.state === 'failed' && <Text accessibilityRole="alert" style={s.error}>Could not send. Nothing was marked as sent.</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={`Send notice to ${t.name} families`} disabled={busy} onPress={() => send(t)} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>{t.state === 'failed' || t.state === 'unsure' ? 'Try sending again' : `Send notice to ${t.name} families`}</Text></Pressable>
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
