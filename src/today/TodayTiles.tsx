import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { Metric, MetricKey, NextClass } from './todayTiles';

// Coach Plus V3 Today: three stat tiles (each opens its Definition view) and the Next class hero.
const BG: Record<MetricKey, string> = { fees: c.mint, att: c.blue, upd: c.sun };
type Props = { metrics: Metric[]; next: NextClass | null; onMetric: (key: MetricKey) => void; onOpenClass: (id: string) => void };

export function TodayTiles({ metrics, next, onMetric, onOpenClass }: Props) {
  return <>
    {metrics.length > 0 && <View style={s.stats}>
      {metrics.map(m => <Pressable key={m.key} accessibilityRole="button" accessibilityLabel={`${m.title}: ${m.value}. Open definition`} onPress={() => onMetric(m.key)} style={[s.tile, { backgroundColor: BG[m.key] }]}>
        <Text style={[s.value, !m.available && s.valueMuted]}>{m.value}</Text>
        <Text style={s.title}>{m.title}</Text>
      </Pressable>)}
    </View>}
    {next && <View style={s.hero}>
      <View style={s.heroText}><Text style={s.heroSmall}>{`Next class · ${next.label}`}</Text><Text style={s.heroName}>{next.batchName}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Open ${next.batchName}`} onPress={() => onOpenClass(next.id)} style={s.open}><Text style={s.openText}>Open</Text></Pressable>
    </View>}
  </>;
}

export function MetricDefinition({ metric, onOpenSource }: { metric: Metric; onOpenSource: () => void }) {
  return <View>
    <Text accessibilityRole="header" style={s.defValue}>{metric.value}</Text>
    <Text style={s.period}>{`${metric.title} · ${metric.period}`}</Text>
    <View style={s.card}>
      <Text style={s.h3}>Definition</Text><Text style={s.p}>{metric.def}</Text>
      <Text style={s.h3}>Source records</Text><Text style={s.p}>{metric.src}</Text>
      {!metric.available && !!metric.reason && <Text style={s.p}>{metric.reason}</Text>}
      <Text style={s.p}>{metric.available ? 'Freshness: calculated when Today opened.' : 'This figure is not available yet.'}</Text>
    </View>
    <Pressable accessibilityRole="button" onPress={onOpenSource} style={s.source}><Text style={s.openText}>Open source records</Text></Pressable>
  </View>;
}

const s = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 6, marginTop: 10, marginBottom: 6 },
  tile: { flex: 1, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 8, minHeight: 64, justifyContent: 'center' },
  value: { color: '#0b1a28', fontSize: 20, fontWeight: '800' },
  valueMuted: { fontSize: 14, lineHeight: 22 },
  title: { color: '#0b1a28', fontSize: 11, fontWeight: '700' },
  hero: { backgroundColor: c.sky, borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  heroText: { flex: 1 },
  heroSmall: { color: '#06202f', fontSize: 11 },
  heroName: { color: '#06202f', fontSize: 15, fontWeight: '800' },
  open: { backgroundColor: '#000', minHeight: 44, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  openText: { color: '#fff', fontSize: 13.5, fontWeight: '800' },
  defValue: { color: c.white, fontSize: 30, fontWeight: '800' },
  period: { color: '#9eb2c4', fontSize: 13, marginBottom: 10 },
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 6 },
  h3: { color: c.white, fontSize: 14, fontWeight: '800', marginTop: 4 },
  p: { color: '#9eb2c4', fontSize: 13, lineHeight: 20 },
  source: { backgroundColor: '#000', borderWidth: 1, borderColor: c.border, minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});
