import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { SafetyBadge, SafetyFlagsNotice, useSafetyFlags } from '../safety/SafetyIndicator';
import { flagsLoaderFor } from '../safety/service';
import { coachV6 } from '../ui/v6/flag';
import { AssistantScreen } from '../v6/more/AssistantScreens';
import { ALREADY_SAVED, MARKS, assistantClasses, isSaved, assistantRoster, assistantSave, markAll, type Access, type AssistantClass, type Mark, type Roster, type RpcLike } from './rules';

// The whole app for a read-only assistant (G7 step 1, ST-R1, ST-R6, ST-R8): their classes, a roster, attendance. Nothing else is reachable from here.
// Exported from this file, not a file of its own: testing/v4/unit/classday/S-40 reads the assistant's logic here.
const classTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const accessEnds = (access: Access) => new Date(access.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export function useAssistantAttendance(access: Access, client: RpcLike | null, now: () => Date) {
  const [classes, setClasses] = useState<AssistantClass[] | null>(null), [failed, setFailed] = useState(false), [roster, setRoster] = useState<Roster | null>(null), [marks, setMarks] = useState<Record<string, Mark>>({});
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const lock = useRef(false);
  const safety = useSafetyFlags(access.academy_id, useMemo(() => flagsLoaderFor(client), [client])); // ids only; the server limits an assistant to their batches
  const load = useCallback(async () => { const r = await assistantClasses(client, now()); if (r.ok) { setClasses(r.rows); setFailed(false); } else setFailed(true); }, [client, now]);
  useEffect(() => { void load(); }, [load]);
  async function open(id: string) {
    if (lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try { const r = await assistantRoster(client, id); if (r.ok) { setRoster(r.roster); setMarks(Object.fromEntries(r.roster.students.filter(x => x.mark).map(x => [x.id, x.mark as Mark]))); } else setError(r.reason); } finally { lock.current = false; setBusy(false); }
  }
  async function save() {
    if (!roster || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try { const r = await assistantSave(client, roster, marks); if (r.ok) { setNotice('Attendance saved.'); setRoster(null); await load(); } else setError(r.reason); } finally { lock.current = false; setBusy(false); }
  }
  return {
    when: classTime, ends: accessEnds(access), classes, failed, roster, marks, busy, error, notice, safety, open, save,
    mark: (student: string, m: Mark) => setMarks(x => ({ ...x, [student]: m })), everyonePresent: () => { if (roster) setMarks(markAll(roster, 'present')); },
    back: () => { setRoster(null); setError(''); }, retry: () => { setFailed(false); void load(); },
  };
}
export type AssistantAttendanceState = ReturnType<typeof useAssistantAttendance>;

const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const realNow = () => new Date(); // module-level so `load` keeps one identity (a fresh default each render would reload forever)
export function AssistantAttendance({ access, client = supabase as unknown as RpcLike | null, now = realNow, footer }: { access: Access; client?: RpcLike | null; now?: () => Date; footer?: React.ReactNode }) {
  const a = useAssistantAttendance(access, client, now);
  return coachV6() ? <AssistantScreen access={access} a={a} footer={footer} /> : <Earlier access={access} a={a} footer={footer} />;
}
function Earlier({ access, a, footer }: { access: Access; a: AssistantAttendanceState; footer?: React.ReactNode }) {
  const { classes, failed, roster, marks, busy, error, notice, safety, open, save, mark, back } = a;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>{access.academy_name}</Text>
    <Text style={s.small}>You can mark attendance for: {access.batches.map(b => b.name).join(', ') || 'no batches'}. Access ends {a.ends}.</Text>
    {!!notice && <Text style={s.ok} accessibilityLiveRegion="polite">{notice}</Text>}
    {!!error && <Text style={s.err} accessibilityRole="alert">{error}</Text>}
    {roster && isSaved(roster) ? <>
      <Text style={s.bold}>{ALREADY_SAVED}</Text>
      <SafetyFlagsNotice state={safety} />
      {roster.students.map(st => <View key={st.id} style={s.row}><Text style={s.bold}>{st.name}</Text><SafetyBadge state={safety} studentId={st.id} /><Text style={s.small}>{st.mark ?? 'not marked'}</Text></View>)}
      <Btn label="Back to classes" soft onPress={back} />
    </> : roster ? <>
      <Text style={s.bold}>Mark each student</Text>
      <SafetyFlagsNotice state={safety} />
      {roster.status === 'cancelled' && <Text style={s.err}>This class is cancelled.</Text>}
      {roster.students.length === 0 && <Text style={s.small}>No students are enrolled in this class.</Text>}
      {roster.students.map(st => <View key={st.id} style={s.row}><Text style={s.bold}>{st.name}</Text><SafetyBadge state={safety} studentId={st.id} /><View style={s.line}>{MARKS.map(m => <Pressable key={m} accessibilityRole="radio" accessibilityLabel={`${st.name} ${m}`} accessibilityState={{ checked: marks[st.id] === m }} aria-checked={marks[st.id] === m} onPress={() => mark(st.id, m)} {...({ onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); mark(st.id, m); } } } as object)} style={[s.chip, marks[st.id] === m && s.chipOn]}><Text style={marks[st.id] === m ? s.chipOnText : s.softText}>{m}</Text></Pressable>)}</View></View>)}
      <View style={s.line}><Btn label="Mark everyone present" soft disabled={busy || roster.students.length === 0} onPress={a.everyonePresent} /><Btn label="Save attendance" disabled={busy || roster.students.length === 0 || roster.status === 'cancelled'} onPress={save} /><Btn label="Back to classes" soft disabled={busy} onPress={back} /></View>
    </> : failed ? <><Text style={s.err} accessibilityRole="alert">Your classes could not be loaded.</Text><Btn label="Try again" soft onPress={a.retry} /></>
      : classes === null ? <Text style={s.small}>Loading your classes…</Text>
      : classes.length === 0 ? <Text style={s.small}>No classes in your batches in the last 3 days or the next day.</Text>
      : classes.map(k => <Btn key={k.id} label={`Open ${k.batch_name} ${a.when(k.starts_at)}`} soft={k.status === 'cancelled'} disabled={busy} onPress={() => open(k.id)} />)}
    {footer}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10, margin: 18 }, title: { fontSize: 20, fontWeight: '700', color: c.white },
  small: { fontSize: 13, lineHeight: 20, color: c.muted }, bold: { fontSize: 13.5, fontWeight: '700', color: c.white }, err: { color: c.rose, fontSize: 13, lineHeight: 19 }, ok: { color: c.mint, fontSize: 13, lineHeight: 19 },
  row: { gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 }, line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { backgroundColor: c.white, minHeight: 44, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, btnText: { color: c.black, fontWeight: '800', fontSize: 13.5 },
  soft: { backgroundColor: c.raised }, softText: { color: c.white, fontWeight: '700', fontSize: 13 },
  chip: { minHeight: 40, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.raised, borderWidth: 1, borderColor: c.border }, chipOn: { backgroundColor: c.white }, chipOnText: { color: c.black, fontWeight: '800', fontSize: 13 },
});
