import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import type { WeekWarningCounts } from './myWeek';

// v4 Today top block (prototype V.today): Run one-minute class, Timing clash, Speak feedback. Class names and counts only.
export function OneMinuteCard({ next, onRun }: { next: { id: string; label: string; batchName: string } | null; onRun: (id: string) => void }) {
  if (!next) return null;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>{next.batchName} · {next.label}</Text>
    <Text style={s.body}>Attendance, today's topics and a few children, in one flow. Attendance comes first, so notes only go to children who were there.</Text>
    <Pressable accessibilityRole="button" onPress={() => onRun(next.id)} style={s.button}><Text style={s.label}>Run one-minute class</Text></Pressable>
  </View>;
}
export function TimingClashRow({ counts, onOpen }: { counts: WeekWarningCounts; onOpen: () => void }) {
  if (!counts.clash && !counts.travel) return null;
  const title = counts.clash ? 'Timing clash today' : 'Short travel gap today';
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. Check My Week`} onPress={onOpen} style={s.row}><Text style={s.title}>{title}</Text><Text style={s.body}>Check My Week</Text></Pressable>;
}
export function SpeakFeedbackCard({ onOpen }: { onOpen: () => void }) {
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>🎙 Speak your feedback</Text>
    <Text style={s.body}>Talk about the class. We split it by child. You approve.</Text>
    <Pressable accessibilityRole="button" onPress={onOpen} style={s.button}><Text style={s.label}>Speak feedback</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  card: { borderRadius: v4.radius.button, padding: 12, marginTop: 8, gap: 6, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  row: { minHeight: v4.size.tap, borderRadius: v4.radius.button, padding: 12, marginTop: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, body: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  button: { minHeight: v4.size.tap, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised }, label: { color: c.white, fontSize: 13.5, fontWeight: '800' },
});
