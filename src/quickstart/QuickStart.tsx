import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { nextPlan, parseChildNames, pendingStore, quickStartFailure, runQuickStart, validateQuickStart, type Deps, type Plan } from './plan';

// Shown on Today for a brand-new coach. Nothing is marked present here: it only creates the class and opens attendance.
export function QuickStart({ deps, onReady, storeKey, existingClassNames = [], classLengthMin, setup }: { deps: Deps; onReady: (classId: string) => void; storeKey?: string; existingClassNames?: string[]; /** FB18-E: the class length from setup, reused for the end time. */ classLengthMin?: number;
  /** FB18-E: answers the coach already gave at setup. A given answer is never asked again (the field is not shown). */ setup?: { className?: string; startTime?: string } }) {
  const [batchName, setBatchName] = useState(setup?.className ?? ''); const [startTime, setStartTime] = useState(setup?.startTime ?? ''); const [childText, setChildText] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  // QA-DEF-2415: the same-first-name warning is worked out as the names are typed, so it is seen before Create (S-03 N4).
  const warning = useMemo(() => parseChildNames(childText).warnings.join(' '), [childText]);
  const resumed = storeKey ? pendingStore.get(storeKey) : undefined;
  const plan = useRef<Plan | null>(resumed?.plan ?? null); const done = useRef<Set<string>>(resumed?.done ?? new Set());
  useEffect(() => { if (resumed) { setBatchName(resumed.plan.batchName); setStartTime(resumed.plan.startTime); setChildText(resumed.plan.names.join('\n')); } }, []);
  async function start() {
    if (busy) return;
    const problem = validateQuickStart({ batchName, startTime, childText, existingClassNames }); if (problem) { setError(problem); return; }
    const names = parseChildNames(childText).names;
    plan.current = nextPlan(plan.current, { batchName, startTime, names }, randomUUID);
    setBusy(true); setError('');
    const result = await runQuickStart(plan.current!, deps, done.current, classLengthMin);
    setBusy(false);
    if (storeKey) { if (result.failed) pendingStore.set(storeKey, { plan: plan.current!, done: done.current }); else pendingStore.clear(storeKey); }
    if (result.failed) { setError(quickStartFailure(result)); return; }
    onReady(plan.current!.classId);
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Start with one class</Text>
    <Text style={s.hint}>Three answers, about a minute. You can change everything later.</Text>
    {!setup?.className && <><Text style={s.label}>Class name</Text>
    <TextInput accessibilityLabel="Class name" value={batchName} onChangeText={v => { setBatchName(v); setError(''); }} placeholder="e.g. Saturday Art" style={s.input} editable={!busy} /></>}
    <Text style={s.label}>First names, one per line</Text>
    <TextInput accessibilityLabel="First names, one per line" value={childText} onChangeText={v => { setChildText(v); setError(''); }} multiline placeholder={'Aarav\nBela'} style={[s.input, { minHeight: 90 }]} editable={!busy} />
    {!setup?.startTime && <><Text style={s.label}>Start time today (24-hour)</Text>
    <TextInput accessibilityLabel="Start time today (24-hour)" value={startTime} onChangeText={v => { setStartTime(v); setError(''); }} placeholder="16:30" style={s.input} editable={!busy} /></>}
    {!!warning && <Text accessibilityLiveRegion="polite" style={s.hint}>{warning}</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Create my class" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => { void start(); }} style={[s.button, busy && { opacity: 0.6 }]}>
      <Text style={s.buttonText}>{busy ? 'Setting up…' : 'Create my class'}</Text></Pressable>
    <Text style={s.hint}>No one is marked present until you mark and save.</Text>
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, hint: { color: c.text, opacity: 0.7, marginTop: 4 },
  label: { color: c.text, fontWeight: '600', marginTop: 10 }, input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 4, color: c.text },
  error: { color: '#B3261E', marginTop: 8 }, button: { backgroundColor: c.text, borderRadius: 12, padding: 14, marginTop: 12, alignItems: 'center' }, buttonText: { color: c.surface, fontWeight: '700' },
});
