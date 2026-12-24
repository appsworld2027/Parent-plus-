import { type ChildName, childNamesOf } from '../shared/childNames';
import React, { useRef, useState } from 'react';
import { assertWithinPages } from '../shared/paging';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { randomUUID } from 'expo-crypto';
import { supabase } from '../auth/client';
import { wallTime } from '../classes/model';
import { isSentReport, sendMonthlyReportInApp } from './sendReport';
import { approveCard, draftCard, factsFingerprint } from './childCard';
import { ChildCardPanel } from './ChildCardPanel';
import { cutChars, monthKey, monthLabel, monthlyReport, previousMonth, type Report } from './monthlyReport';

// Monthly progress report for one child (M2-23). Built only from attendance and recorded observations the coach already saved.
// Facts are read for the chosen month only (range queries, paged) so long histories are never silently cut off.
// Only notes written for this ONE student are used: a note for a whole batch can mention other children and never goes into one family's report.
export const pagedAll = async <T,>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) => {
    const all: T[] = [];
    for (let o = 0; ; o += 500) { assertWithinPages(o, 500, 'report rows'); const r = await build(o, o + 499); if (r.error) throw r.error; all.push(...(r.data ?? [])); if ((r.data?.length ?? 0) < 500) return all; }
  };
export async function loadFacts(db: NonNullable<typeof supabase>, academy: string, student: string, month: string, timezone: string) {
  const paged = pagedAll;
  const [y, m] = month.split('-').map(Number);
  const start = wallTime(`${month}-01`, '00:00', timezone), end = wallTime(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`, '00:00', timezone);
  const sessions = await paged<{ id: string; starts_at: string; status: string }>((f, t) => db.from('class_sessions').select('id,starts_at,status').eq('academy_id', academy).gte('starts_at', start).lt('starts_at', end).order('starts_at').range(f, t));
  const live = new Map(sessions.filter(x => x.status !== 'cancelled').map(x => [x.id, x.starts_at]));
  const marks: { status: string; starts_at: string }[] = []; const ids = [...live.keys()];
  for (let i = 0; i < ids.length; i += 100) {
    const rows = await paged<{ session_id: string; status: string }>((f, t) => db.from('attendance').select('session_id,status').eq('academy_id', academy).eq('student_id', student).in('session_id', ids.slice(i, i + 100)).order('session_id').range(f, t));
    for (const r of rows) marks.push({ status: r.status, starts_at: live.get(r.session_id)! });
  }
  const obs = await paged<{ id: string; note: string; recorded_at: string | null; audience: string }>((f, t) => db.from('observations').select('id,note,recorded_at,audience').eq('academy_id', academy).eq('status', 'recorded').eq('audience', 'student').gte('recorded_at', start).lt('recorded_at', end).order('id').range(f, t));
  const notes: { recorded_at: string; note: string }[] = [];
  for (let i = 0; i < obs.length; i += 100) {
    const chunk = obs.slice(i, i + 100);
    const rec = await paged<{ observation_id: string; student_id: string }>((f, t) => db.from('observation_recipients').select('observation_id,student_id').eq('academy_id', academy).in('observation_id', chunk.map(o => o.id)).order('observation_id').range(f, t));
    for (const o of chunk) { if (isSentReport(o.note)) continue; const mine = rec.filter(r => r.observation_id === o.id); if (o.recorded_at && mine.length === 1 && mine[0].student_id === student) notes.push({ recorded_at: o.recorded_at, note: o.note }); }
  }
  // DEF-B5: names of the other children in this academy, so a note or Next line naming one is kept out of this family's text. A failed read fails the whole preparation (nothing is shown unchecked).
  const people = await paged<{ id: string; name: string; archived_at: string | null }>((f, t) => db.from('students').select('id,name,archived_at').eq('academy_id', academy).neq('id', student).order('id').range(f, t));
  return { marks, notes, others: childNamesOf(people.filter(p => p.name)) };
}
export function MonthlyReportCard({ academy, academyName, timezone, student, name, phone, stages = [], disabled }: { academy: string; stages?: string[]; academyName: string; timezone: string; student: string; name: string; phone?: string | null; disabled: boolean }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [view, setView] = useState<{ month: string; student: string; marks: { status: string; starts_at: string }[]; notes: { recorded_at: string; note: string }[]; others: ChildName[] } | null>(null), [next, setNext] = useState(''), [sending, setSending] = useState(false), [sent, setSent] = useState(false), [sendError, setSendError] = useState('');
  const ids = useRef<{ obs: string; req: string } | null>(null);
  const [panelSent, setPanelSent] = useState<string | null>(null);
  const current = useRef(student); current.current = student;
  const thisMonth = monthKey(new Date().toISOString(), timezone);
  async function prepare(month: string) {
    if (busy || disabled) return; setBusy(true); setError(''); setSent(false); setSendError(''); ids.current = null; setView(null);
    try { const f = await loadFacts(supabase!, academy, student, month, timezone); if (current.current !== student) return; setView({ month, student, marks: f.marks, notes: f.notes, others: f.others }); }
    catch { setError('The report could not be prepared. Check the connection and try again.'); }
    finally { if (current.current === student) setBusy(false); }
  }
  const shown = view && view.student === student ? view : null;
  const report: Report | null = shown ? monthlyReport(academyName, name, shown.month, timezone, shown.marks, shown.notes, next, shown.others) : null;
  async function send() {
    if (!report || report.empty || sending || sent || !supabase) return;
    if (shown && panelSent === shown.month) { setSendError('This month\'s card was already sent from the approved card. Nothing was sent again.'); return; }
    setSending(true); setSendError('');
    ids.current = ids.current ?? { obs: randomUUID(), req: randomUUID() };
    try {
      // S-27: the send is the coach's approval. Approval is tied to the records that were previewed; if they changed, nothing is sent and the card is re-previewed.
      const shownFacts = { marks: shown!.marks, notes: shown!.notes, others: shown!.others };
      const fresh = await loadFacts(supabase, academy, student, shown!.month, timezone);
      if (current.current !== student) return;
      if (factsFingerprint(fresh) !== factsFingerprint(shownFacts)) { ids.current = null; setView({ month: shown!.month, student, marks: fresh.marks, notes: fresh.notes, others: fresh.others }); setSendError('The records changed since you previewed this report, so the approval was withdrawn and nothing was sent. Read the updated report, then send again.'); return; }
      try { approveCard(draftCard(report, fresh, shown!.month, student), fresh, new Date()); } catch (e) { setSendError(e instanceof Error ? e.message : 'This report cannot be approved.'); return; }
      await sendMonthlyReportInApp(supabase as never, { academy, student, text: report.text, observationId: ids.current.obs, requestId: ids.current.req, previewed: true }); setSent(true); }
    catch { setSendError('The report could not be sent. Nothing was lost. Check the connection and try again.'); }
    finally { setSending(false); }
  }
  return <View style={{ gap: 10 }}>{!shown && <ChildCardPanel key={`panel-${student}`} academy={academy} academyName={academyName} timezone={timezone} student={student} name={name} disabled={disabled} onSent={setPanelSent} />}
  <View style={s.card}><Text style={s.title}>Child card: monthly progress report</Text>
    <Text style={s.body}>A short summary of {name}'s attendance, up to three dated notes and, if you add it, what the class works on next. Child reports are shared inside the app only, never by WhatsApp. Only notes you wrote for this child alone are included. Read the text before it is shared.</Text>
    <View style={s.row}>{[thisMonth, previousMonth(thisMonth)].map(m => <Pressable key={m} accessibilityRole="button" accessibilityLabel={`Prepare ${monthLabel(m)} report`} disabled={busy || disabled} onPress={() => { void prepare(m); }} style={s.btn}><Text style={s.btnText}>{monthLabel(m)}</Text></Pressable>)}</View>
    <TextInput accessibilityLabel="What the class works on next (optional)" value={next} onChangeText={v => setNext(cutChars(v, 120))} placeholder="What the class works on next (optional)" style={s.input} />
    {stages.length > 0 && <View style={s.row}>{stages.map(g => <Pressable key={g} accessibilityRole="button" accessibilityLabel={`Use stage ${g} as next`} onPress={() => setNext(cutChars(g, 120))} style={s.btn}><Text style={s.btnText}>{g}</Text></Pressable>)}</View>}
    {!!report?.nextBlocked && <Text accessibilityRole="alert" style={s.err}>{report.nextBlocked}</Text>}
    {!!report?.noteWarning && <Text accessibilityRole="alert" style={s.err}>One of the notes sounds like a deadline, rank or comparison. Read it and edit the note before sharing.</Text>}
    {!!report && report.namedNotes > 0 && <Text accessibilityRole="alert" style={s.err}>{report.namedNotes === 1 ? 'One note names another child, so it was left out of this report.' : `${report.namedNotes} notes name another child, so they were left out of this report.`} Edit the note if it should be included.</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!!shown && <Pressable accessibilityRole="button" accessibilityLabel="Back to card" onPress={() => { setView(null); setSent(false); setSendError(''); }} style={s.btn}><Text style={s.btnText}>Back to card</Text></Pressable>}
    {report && <><Text style={s.report} selectable>{report.text}</Text>
      {report.empty && <Text style={s.body}>There is nothing to share for this month yet.</Text>}
      {!report.empty && <Text style={s.body}>This report stays inside the app. Only {name}'s family in the Parent app can read it; it is never sent by WhatsApp.</Text>}
      {!report.empty && !report.nextBlocked && !sent && <Pressable accessibilityRole="button" accessibilityLabel="Send report in app" disabled={sending || disabled} onPress={() => { void send(); }} style={s.btn}><Text style={s.btnText}>{sending ? 'Sending…' : 'Send in app'}</Text></Pressable>}
      {!!sendError && <Text accessibilityRole="alert" style={s.err}>{sendError}</Text>}
      {sent && <Text accessibilityRole="alert" style={s.body}>Sent in the app. {name}'s family will see it in the Parent app once their account is linked.</Text>}</>}
  </View>
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 }, title: { fontSize: 16, fontWeight: '800', color: c.text }, body: { fontSize: 13, color: c.muted ?? c.text },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' }, btn: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 }, btnText: { fontWeight: '800', color: c.text }, err: { color: c.rose ?? '#b00', fontSize: 13 }, report: { fontSize: 13, color: c.text }, input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 10, color: c.text } });
