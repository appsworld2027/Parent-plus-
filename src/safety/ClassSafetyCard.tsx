import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';

import { safetyLines, type SafetyLine } from './lines';
export async function loadClassSafetyNotes(studentIds: string[]): Promise<{ student_id: string; note: string }[]> {
  if (!supabase) throw new Error('Unavailable'); if (!studentIds.length) return [];
  const r = await supabase.from('student_safety_notes').select('student_id,note').in('student_id', studentIds).limit(500);
  if (r.error) throw r.error; return (r.data ?? []) as { student_id: string; note: string }[];
}
// Coach-only (the table is readable by the academy owner only). A failed load says so; it never reads as "no notes".
// V1-03: the card sits on cream, so its text is set dark explicitly (the theme text colour is near-white and was unreadable here). Contrast is tested.
export const SAFETY_CARD_COLORS = { background: '#FFF4E5', title: '#2B1D0E', line: '#2B1D0E', error: '#8C1D18' } as const;
export function ClassSafetyCard({ roster, load = loadClassSafetyNotes }: { roster: { id: string; name: string }[]; load?: typeof loadClassSafetyNotes }) {
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'failed' } | { kind: 'ready'; lines: SafetyLine[] }>({ kind: 'loading' });
  const key = roster.map(x => x.id).join(',');
  useEffect(() => {
    let active = true; setState({ kind: 'loading' });
    load(roster.map(x => x.id)).then(n => { if (active) setState({ kind: 'ready', lines: safetyLines(roster, n) }); }).catch(() => { if (active) setState({ kind: 'failed' }); });
    return () => { active = false; };
  }, [key, load]);
  if (state.kind === 'loading') return null;
  if (state.kind === 'failed') return <View style={s.card}><Text accessibilityRole="alert" style={s.error}>Safety notes could not load. Check allergies and health needs yourself before class.</Text></View>;
  if (!state.lines.length) return null;
  return <View style={s.card} accessibilityLabel="Safety notes for this class">
    <Text style={s.title}>Safety notes for this class (private to you)</Text>
    {state.lines.map(l => <Text key={l.name} style={s.line}>{l.name}: {l.note}</Text>)}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: SAFETY_CARD_COLORS.background, borderWidth: 1, borderColor: c.sun, borderRadius: 12, padding: 12, marginVertical: 8 }, title: { color: SAFETY_CARD_COLORS.title, fontWeight: '700' }, line: { color: SAFETY_CARD_COLORS.line, marginTop: 3 }, error: { color: SAFETY_CARD_COLORS.error } });
