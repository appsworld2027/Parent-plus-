import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { deviceStorage } from '../deviceStorage';
import { loadTicks, type KV } from '../teachingpath/store';
import { homeIdeas, tickedSkills } from '../teachingpath/skills';
import { promiseIn } from '../teachingpath/promise';
import { approveCard, cardStatus, draftCard, factsFingerprint, type CardFacts, type ChildCard } from './childCard';
import { sendMonthlyReportInApp } from './sendReport';
import { cutChars, flagged, mentionsOtherChild, monthKey, monthLabel, monthlyReport } from './monthlyReport';
import { loadFacts } from './MonthlyReportCard';
// V7 child card (v4 view `card`, S-27): this month's facts in sections, one optional idea for home, an explicit Approve card.
// Approval is stored on the device with a fingerprint of the records; if attendance or a note changes afterwards it is withdrawn and the coach must check and approve again.
// S-27 T9: the approval is also stored in public.child_cards (approve_child_card; fails closed: no server approval, no approval) and withdrawn there
// (withdraw_child_card) on reopen or when the records change. Parents can read only approved cards of their own linked child (RLS).
export const THIN_V4 = 'Only a little was noted this month. This says nothing about how the child is doing.';
export const WITHDRAWN_V4 = 'The records changed after you approved this card. Check it again.';
export const NOTHING_TO_SHARE = 'There is nothing recorded to share yet.';
// S-27 (c), PROVISIONAL decision by P28 (6 Dec 2026, DECISIONS_LOG): a sent card is a dated snapshot; a later change produces a new card.
export const SNAPSHOT_V4 = 'A sent card is a dated snapshot. If the records change later, you approve and send a new card; the one already sent is never edited.';
export const WITHDRAW_FAILED = 'The card could not be withdrawn. Check the connection and try again.';
const key = (academy: string, student: string, month: string) => `childcard:v1:${academy}:${student}:${month}`;
type Rpc = (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: unknown }>;
const serverReason = (e: unknown) => { const x = e as { code?: string; message?: string } | null; return x?.code === '22023' && typeof x.message === 'string' && x.message.trim() ? x.message : ''; };
const server = (): Rpc | null => { const r = (supabase as unknown as { rpc?: Rpc } | null)?.rpc; return typeof r === 'function' ? r.bind(supabase) : null; };
type Saved = { fingerprint: string; approvedAt: string; idea: string; text: string; sent?: boolean };
async function readSaved(kv: KV, k: string): Promise<Saved | null> { try { const raw = await kv.getItem(k); if (!raw) return null; const v = JSON.parse(raw); return typeof v?.fingerprint === 'string' && typeof v.approvedAt === 'string' ? { fingerprint: v.fingerprint, approvedAt: v.approvedAt, idea: typeof v.idea === 'string' ? v.idea : '', text: typeof v.text === 'string' ? v.text : '', sent: v.sent === true } : null; } catch { return null; } }
// QA-DEF-2503: after signing in again (empty device storage) the approved public.child_cards row is the saved approval; its signature is the
// facts fingerprint, so the check below still withdraws it when the records changed. A failed read means "not approved" (fail closed).
async function readServerApproval(academy: string, student: string, month: string): Promise<Saved | null> {
  try {
    const r = await (supabase as unknown as { from: (t: string) => any }).from('child_cards').select('status,signature,idea,card_text,approved_at').eq('academy_id', academy).eq('student_id', student).eq('month', month).eq('status', 'approved').limit(1);
    const row = !r.error && Array.isArray(r.data) ? r.data[0] : null;
    return row && typeof row.signature === 'string' && typeof row.approved_at === 'string' ? { fingerprint: row.signature, approvedAt: row.approved_at, idea: typeof row.idea === 'string' ? row.idea : '', text: typeof row.card_text === 'string' ? row.card_text : '' } : null;
  } catch { return null; }
}
export function ChildCardPanel({ academy, academyName, timezone, student, name, disabled, kv = deviceStorage, onSent }: { academy: string; academyName: string; timezone: string; student: string; name: string; disabled: boolean; kv?: KV; onSent?: (month: string) => void }) {
  const month = monthKey(new Date().toISOString(), timezone), k = key(academy, student, month);
  const [facts, setFacts] = useState<(CardFacts & { student: string }) | null>(null), [saved, setSaved] = useState<Saved | null>(null), [failed, setFailed] = useState(false);
  const [idea, setIdea] = useState(''), [msg, setMsg] = useState(''), [withdrawn, setWithdrawn] = useState(false), [sent, setSent] = useState(false), [busy, setBusy] = useState(false);
  // G7 (P98): the withdraw is awaited and its error checked; the server also withdraws by trigger when the records change (candidate 202612061200).
  const withdrawOnServer = useCallback(async () => { const r = server(); if (!r) return true; try { const { error } = await r('withdraw_child_card', { target_academy: academy, target_student: student, card_month: month }); return !error; } catch { return false; } }, [academy, student, month]);
  const ids = useRef<{ obs: string; req: string } | null>(null), gen = useRef(0), [reload, setReload] = useState(0);
  const load = useCallback(async () => {
    if (!supabase) { setFailed(true); return null; }
    try { const f = await loadFacts(supabase, academy, student, month, timezone); const s = (await readSaved(kv, k)) ?? (await readServerApproval(academy, student, month)); return { f: { marks: f.marks, notes: f.notes, others: f.others, student }, s }; } catch { setFailed(true); return null; }
  }, [academy, student, month, timezone, kv, k, reload]);
  useEffect(() => { let on = true; setFacts(null); setSaved(null); setFailed(false); setMsg(''); setSent(false); setWithdrawn(false); ids.current = null; void load().then(r => { if (!on || !r) return; setFacts(r.f); if (r.s && r.s.fingerprint === factsFingerprint(r.f)) { setSaved(r.s); setIdea(r.s.idea); setSent(!!r.s.sent); } else { setIdea(r.s?.idea ?? ''); if (r.s) { setWithdrawn(true); void kv.removeItem(k); void withdrawOnServer().then(ok => { if (on && !ok) setMsg(WITHDRAW_FAILED); }); } } }); return () => { on = false; }; }, [load, kv, k, withdrawOnServer]);
  if (failed) return <View style={s.card}><Text accessibilityRole="alert" style={s.err}>The card could not be prepared. Check the connection and try again.</Text><Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => setReload(n => n + 1)} style={s.chip}><Text style={s.btnText}>Try again</Text></Pressable></View>;
  if (!facts || facts.student !== student) return <View style={s.card}><Text style={s.body}>Preparing {name}'s card…</Text></View>;
  const report = monthlyReport(academyName, name, month, timezone, facts.marks, facts.notes, '', facts.others);
  const ideaProblem = idea.trim() && (mentionsOtherChild(idea, facts.others, name) ? 'The idea names another child. Write it without any child\'s name.' : flagged(idea) ? 'The idea sounds like a deadline, rank or comparison. Rewrite it as something to try at home.' : promiseIn([idea]) ? 'The idea promises an outcome. Rewrite it as something to try.' : '');
  const approved = !!saved && cardStatus({ ...draftCard(report, facts, month, student), fingerprint: saved.fingerprint, approvedAt: saved.approvedAt }, facts) === 'approved' && saved.idea === idea.trim();
  const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: timezone, day: 'numeric', month: 'short' }).format(new Date(iso));
  async function approve() {
    setMsg(''); setWithdrawn(false); gen.current++; ids.current = null;
    if (report.empty) { setMsg(NOTHING_TO_SHARE); return; }
    if (ideaProblem) { setMsg(ideaProblem); return; }
    try { const card = approveCard(draftCard(report, facts!, month, student), facts!, new Date()); const r = server();
      if (r) { const { error } = await r('approve_child_card', { target_academy: academy, target_student: student, card_month: month, card_signature: card.fingerprint, card_idea: idea.trim(), card_body: report.text }); if (error) { setMsg(serverReason(error) || 'The card could not be approved. Check the connection and try again.'); return; } }
      const sv = { fingerprint: card.fingerprint, approvedAt: card.approvedAt!, idea: idea.trim(), text: report.text }; await kv.setItem(k, JSON.stringify(sv)); setSaved(sv); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'The card could not be approved.'); }
  }
  async function reopen() { gen.current++; ids.current = null; if (!(await withdrawOnServer())) { setMsg(WITHDRAW_FAILED); return false; } try { await kv.removeItem(k); } catch { try { await kv.setItem(k, ''); } catch { setMsg('Could not reopen the card on this device. Try again.'); return false; } } setSaved(null); setSent(false); setMsg(''); return true; }
  async function suggest() { try { const h = await loadTicks(kv, academy, student); const first = homeIdeas(tickedSkills(h))[0]; setMsg(first ? '' : 'Tick a skill for this child first to get a suggested idea.'); if (first) { setIdea(first); setSaved(null); } } catch { setMsg('The skills could not be read.'); } }
  async function send() {
    if (!approved || busy || disabled || !supabase || !saved) return; setBusy(true); setMsg(''); const my = gen.current;
    try {
      const r = await load();
      if (gen.current !== my) return; // reopened or re-approved while the records were being re-read: this send is void
      const fresh = r ? monthlyReport(academyName, name, month, timezone, r.f.marks, r.f.notes, '', r.f.others) : null;
      if (!r || !fresh || r.f.student !== student || factsFingerprint(r.f) !== saved.fingerprint || (saved.text && fresh.text !== saved.text)) { if (await reopen()) { setFacts(r?.f ?? facts); setWithdrawn(true); } return; }
      ids.current = ids.current ?? { obs: randomUUID(), req: randomUUID() };
      const text = fresh.text.replace(/\n\n— Your coach$/, '') + (idea.trim() ? `\n\nOne idea for home: ${cutChars(idea.trim(), 200)}` : '') + '\n\n— Your coach';
      await sendMonthlyReportInApp(supabase as never, { academy, student, text, observationId: ids.current.obs, requestId: ids.current.req, previewed: true }); setSent(true); onSent?.(month); const done = { ...saved, sent: true }; setSaved(done); try { await kv.setItem(k, JSON.stringify(done)); } catch { /* the sent state stays on screen for this visit */ }
    } catch { setMsg('The card could not be sent. Nothing was lost. Check the connection and try again.'); } finally { setBusy(false); }
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>{name} · {monthLabel(month).split(' ')[0]}</Text>
    <Text style={s.body}>This card compares no child with another.</Text>
    <View style={s.sheet}>
      <Text style={s.h}>Attendance</Text>
      <Text style={s.p}>{report.held ? `Came to ${report.attended} of ${report.held} recorded classes` : report.excused ? `${report.excused} excused` : 'No saved attendance'}</Text>
      <Text style={s.h}>What the class worked on while {name} was there</Text>
      <Text style={s.p}>Not recorded</Text>
      <Text style={s.h}>What the coach saw</Text>
      {report.notes.length ? facts.notes.filter(n => report.notes.includes(cutChars(n.note.trim(), 300))).slice(0, 3).map(n => <Text key={n.recorded_at + n.note} style={s.p}>{when(n.recorded_at)}: {cutChars(n.note.trim(), 300)}</Text>) : <Text style={s.p}>Nothing noted yet.</Text>}
      {report.thin && <Text style={s.small}>{THIN_V4}</Text>}
      {!!idea.trim() && !ideaProblem && <View><Text style={s.h}>One idea for home</Text><Text style={s.p}>{cutChars(idea.trim(), 200)}</Text></View>}
    </View>
    {report.noteWarning && <Text accessibilityRole="alert" style={s.err}>One of the notes sounds like a deadline, rank or comparison. Read it and edit the note before sharing.</Text>}
    <Text style={s.h2}>One idea for home (optional)</Text>
    <TextInput accessibilityLabel="One idea for home (optional)" value={idea} onChangeText={v => { setIdea(cutChars(v, 200)); setMsg(''); }} style={s.input} editable={!approved} />
    {!approved && <Pressable accessibilityRole="button" accessibilityLabel="Use a suggested idea" onPress={() => { void suggest(); }} style={s.chip}><Text style={s.btnText}>Use a suggested idea</Text></Pressable>}
    {withdrawn && !approved && <Text accessibilityRole="alert" style={s.err}>{WITHDRAWN_V4}</Text>}
    {!!msg && <Text accessibilityRole="alert" style={s.err}>{msg}</Text>}
    {approved ? <View style={s.col}>
      <Text accessibilityRole="alert" style={s.body}>Approved. Send it to this family inside Parent Plus.</Text>
      {!sent && <Pressable accessibilityRole="button" accessibilityLabel="Send card in Parent Plus" disabled={busy || disabled} onPress={() => { void send(); }} style={s.btn}><Text style={s.btnText}>{busy ? 'Sending…' : 'Send in Parent Plus'}</Text></Pressable>}
      {sent && <Text accessibilityRole="alert" style={s.body}>Sent in the app. {name}'s family will see it once their account is linked.</Text>}
      {sent && <Text style={s.small}>{SNAPSHOT_V4}</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Reopen to edit" disabled={busy} onPress={() => { void reopen(); }} style={s.chip}><Text style={s.btnText}>Reopen to edit</Text></Pressable>
    </View> : <Pressable accessibilityRole="button" accessibilityLabel="Approve card" disabled={disabled} onPress={() => { void approve(); }} style={s.btn}><Text style={s.btnText}>Approve card</Text></Pressable>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 }, title: { fontSize: 18, fontWeight: '800', color: c.text }, body: { fontSize: 13, color: c.muted ?? c.text }, small: { fontSize: 12, color: '#555' },
  sheet: { backgroundColor: '#F6F1E7', borderRadius: 14, padding: 14, gap: 6 }, h: { fontSize: 14, fontWeight: '800', color: '#1b1b1b' }, p: { fontSize: 14, color: '#1b1b1b' }, h2: { fontSize: 14, fontWeight: '800', color: c.text }, col: { gap: 8 },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 10, color: c.text }, btn: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center' }, chip: { borderWidth: 1, borderColor: c.border, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, alignSelf: 'flex-start' }, btnText: { fontWeight: '800', color: c.text }, err: { color: c.rose ?? '#b00', fontSize: 13 } });
