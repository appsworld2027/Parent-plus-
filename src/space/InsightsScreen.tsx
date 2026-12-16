// W2.4 insights screen: "Your coaching at a glance" (V4+ prototype overview). Requirements 5.05 (weekday bars) and 5.06
// (batch comparison). Scheduled time only (5.04); never calls free time availability (P4). Presentation only.
import React from 'react';
import { View } from 'react-native';
import type { Glance } from '../insights';
import { batchComparison, weekdayBars } from './studio';
import { Btn, Card, Eyebrow, H3, P, Screen, Small, Tag, Title, studioColors as c } from './StudioParts';
import { Text } from '../ui/Typography';

// accent: the coach's theme colour for the weekday bars (VIS-08 #1; prototype uses the persona accent); onExplore opens
// "Explore possibilities" (VIS-08 #5). Both optional: without them the screen is the earlier mint, single-purpose one.
export function InsightsScreen({ glance, onBack, accent, onExplore }: { glance: Glance; onBack?: () => void; accent?: string; onExplore?: () => void }) {
  const bars = weekdayBars(glance), rows = batchComparison(glance);
  const max = Math.max(1, ...bars.map(b => b.count));
  return <Screen title="Your coaching at a glance" onBack={onBack}>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {([[glance.batches, 'Batches'], [glance.weeklySessions, 'Weekly classes'], [glance.monthlyAverageSessions, 'Avg. monthly']] as const).map(([n, l]) =>
        <View key={l} style={{ flex: 1 }}><Card><Text style={{ color: c.ink, fontSize: 22, fontWeight: '800' }}>{n}</Text><Small>{l}</Small></Card></View>)}
    </View>
    <Card>
      <Eyebrow>SCHEDULED TEACHING TIME</Eyebrow>
      <Title>{glance.annualHours} hours</Title>
      <P muted>Your potential scheduled teaching time over 52 weeks. {glance.weeklyHours} hours a week.</P>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 12, height: 120 }}>
        {bars.map(b => <View key={b.short} accessible accessibilityLabel={b.label} style={{ alignItems: 'center', flex: 1 }}>
          <View style={{ width: 18, borderRadius: 6, height: b.count ? 12 + (b.count / max) * 80 : 4, backgroundColor: accent ?? '#AEDFC8', opacity: b.count ? 1 : 0.3 }} />
          <Small>{b.short}</Small>
        </View>)}
      </View>
    </Card>
    {rows.length ? <Card>
      <H3>Batch comparison</H3>
      {rows.map(r => <View key={r.batchId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, minHeight: 44 }}>
        <View style={{ flex: 1 }}><Text style={{ color: c.ink, fontWeight: '700' }}>{r.name}</Text><Small>{r.detail}</Small></View>
        <Tag>{r.often}</Tag>
      </View>)}
    </Card> : <Card><P muted>Add your first batch to see your week.</P></Card>}
    {onExplore && <Btn label="Explore possibilities" kind="secondary" onPress={onExplore} />}
  </Screen>;
}
