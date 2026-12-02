import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { FLAGS_FAILED_MESSAGE, flagFor } from './flags';
import { loadSafetyFlags } from './service';

export type FlagsState = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; flags: Set<string> };
// Loads which students have a safety note (ids only). A failed or malformed answer is 'failed', never "nobody".
// `refreshKey`: bump it (e.g. after a note is saved) to reload without blanking the list; a changed academy still clears at once.
export function useSafetyFlags(academy: string, load: (academy: string) => Promise<Set<string> | null> = loadSafetyFlags, refreshKey = 0): FlagsState {
  const [state, setState] = useState<FlagsState>({ status: 'loading' });
  const lastAcademy = useRef(academy);
  useEffect(() => {
    let active = true;
    if (lastAcademy.current !== academy) { lastAcademy.current = academy; setState({ status: 'loading' }); }
    Promise.resolve().then(() => load(academy)).then(f => { if (active) setState(f ? { status: 'ready', flags: f } : { status: 'failed' }); }).catch(() => { if (active) setState({ status: 'failed' }); });
    return () => { active = false; };
  }, [academy, load, refreshKey]);
  return state;
}
// One notice per list when the flags could not load.
export function SafetyFlagsNotice({ state }: { state: FlagsState }) {
  if (state.status !== 'failed') return null;
  return <Text accessibilityRole="alert" style={s.error}>{FLAGS_FAILED_MESSAGE}</Text>;
}
// Small pill beside a child's name. Says that a note exists; never the text. Safe for assistants.
export function SafetyBadge({ state, studentId }: { state: FlagsState; studentId: string }) {
  if (state.status !== 'ready' || flagFor(state.flags, studentId) !== 'flagged') return null;
  return <View accessibilityLabel="Has a safety note" style={s.pill}><Text style={s.pillText}>⚠ Safety note</Text></View>;
}
const s = StyleSheet.create({
  pill: { alignSelf: 'flex-start', backgroundColor: '#FFF4E5', borderColor: '#B26A00', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, marginTop: 4 },
  pillText: { color: '#7A4500', fontWeight: '700', fontSize: 12 }, error: { color: '#B3261E', marginVertical: 6 },
});
