import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { classFailure, loadAttendanceHistory } from './service';
import { correctionProblem, correctionSummary, historyEntries, REASON_MAX, type HistoryEntry } from './history';

const Btn = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, disabled && s.off]}><Text style={s.btnText}>{label}</Text></Pressable>;

// Shown on a saved class once at least one saved mark has been changed. The reason is required (P5-2).
export function CorrectionBox({ count, reason, onReason, onSubmit, busy }: { count: number; reason: string; onReason: (text: string) => void; onSubmit: () => void; busy: boolean }) {
  const problem = count > 0 ? correctionProblem(reason) : null;
  return <View style={s.box}>
    <Text style={s.title}>Correct saved attendance</Text>
    <Text style={s.body}>{correctionSummary(count)} Every change is kept in the class history with your reason.</Text>
    {count > 0 && <>
      <Text style={s.label}>Reason for the correction</Text>
      <TextInput accessibilityLabel="Reason for the correction" value={reason} editable={!busy} maxLength={REASON_MAX} multiline onChangeText={onReason} style={s.input} placeholder="For example: parent called, child was ill" />
      {!!problem && reason.length > 0 && <Text accessibilityRole="alert" style={s.warn}>{problem}</Text>}
      <Btn label={busy ? 'Saving correction…' : 'Save correction with reason'} disabled={busy || !!problem} onPress={onSubmit} />
    </>}
  </View>;
}

// Version history of one class's marks, newest first. Load failure is shown as a failure, never as "no changes".
export function HistoryPanel({ academy, session, names, timezone }: { academy: string; session: string; names: Record<string, string>; timezone: string }) {
  const [state, setState] = useState<{ open: boolean; loading: boolean; error: string; entries: HistoryEntry[] }>({ open: false, loading: false, error: '', entries: [] });
  async function toggle() {
    if (state.open) { setState(v => ({ ...v, open: false })); return; }
    setState({ open: true, loading: true, error: '', entries: [] });
    try { const rows = await loadAttendanceHistory(academy, session); setState({ open: true, loading: false, error: '', entries: historyEntries(rows, names, timezone) }); }
    catch (failure) { setState({ open: true, loading: false, error: classFailure(failure, 'The attendance history could not be loaded. Try again.'), entries: [] }); }
  }
  return <View style={s.box}>
    <Btn label={state.open ? 'Hide attendance history' : 'View attendance history'} disabled={state.loading} onPress={() => { void toggle(); }} />
    {state.open && state.loading && <Text style={s.body}>Loading history…</Text>}
    {state.open && !!state.error && <Text accessibilityRole="alert" style={s.warn}>{state.error}</Text>}
    {state.open && !state.loading && !state.error && !state.entries.length && <Text style={s.body}>No changes recorded yet. Classes saved before this feature show their first mark here only after a correction.</Text>}
    {state.open && state.entries.map(e => <View key={e.key} style={s.row}><Text style={s.title}>{e.title}</Text><Text style={s.body}>{e.detail} · {e.when}</Text></View>)}
  </View>;
}

const s = StyleSheet.create({
  box: { gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised },
  title: { color: c.text, fontSize: 14, fontWeight: '700' }, body: { color: c.muted, fontSize: 12.5, lineHeight: 19 }, label: { color: c.muted, fontSize: 12, fontWeight: '700' },
  warn: { color: c.rose, fontSize: 12.5, lineHeight: 19 }, row: { gap: 2, paddingTop: 6, borderTopWidth: 1, borderTopColor: c.border },
  input: { minHeight: 64, paddingHorizontal: 11, paddingVertical: 10, borderWidth: 1, borderColor: c.border, borderRadius: 12, fontSize: 13, color: c.text, backgroundColor: c.surface },
  btn: { paddingVertical: 12, paddingHorizontal: 16, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: c.white }, btnText: { color: c.black, fontSize: 13.5, fontWeight: '800' }, off: { opacity: 0.5 },
});
