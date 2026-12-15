// V4+ W4 lane L12: "Your coaching at a glance" screen (requirements 5.07, 15.09, 5.08, 5.09; prototype screen `overview`).
// Presentation only: every figure comes from overviewModel (Insights engines + the coach's own input). Renders nothing
// unless the personalised space is on (the mount passes personalisedSpaceEnabled(...) as `enabled`). Colours from the
// coach's theme (contrast measured ≥ 4.5:1 in src/identity); tap targets ≥ 44 px, each labelled.
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { MAX_SAVED, MIN_SAVED, overviewModel, type OverviewInput } from './overview';

const TAP = 44;
// hideTitle: the host already shows the screen title (L13 mount: under L2's insights screen, one title per screen).
export type CoachingOverviewProps = { enabled: boolean; theme: CoachTheme; input: OverviewInput; hideTitle?: boolean };

function Card({ theme, title, children }: { theme: CoachTheme; title: string; children: React.ReactNode }) {
  return <View style={{ borderRadius: 16, marginTop: 12, padding: 14, gap: 6, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.raised }}>
    <Text accessibilityRole="header" aria-level={2} style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>{title}</Text>
    {children}
  </View>;
}
const Line = ({ theme, children, strong }: { theme: CoachTheme; children: React.ReactNode; strong?: boolean }) =>
  <Text style={{ color: strong ? theme.text : theme.muted, fontSize: 13, lineHeight: 18, fontWeight: strong ? '700' : '400' }}>{children}</Text>;

export function CoachingOverview({ enabled, theme, input, hideTitle }: CoachingOverviewProps) {
  const [minutes, setMinutes] = useState(input.minutesPerClass ?? MIN_SAVED);
  useEffect(() => { setMinutes(input.minutesPerClass ?? MIN_SAVED); }, [input.minutesPerClass]);
  if (!enabled) return null;
  const m = overviewModel({ ...input, minutesPerClass: minutes });
  const step = (label: string, sign: string, delta: number) =>
    <Pressable accessibilityRole="button" aria-label={label} onPress={() => setMinutes(v => Math.min(MAX_SAVED, Math.max(MIN_SAVED, v + delta)))}
      style={{ minHeight: TAP, minWidth: TAP, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.raised }}>
      <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{sign}</Text>
    </Pressable>;

  return <View style={{ padding: 16, backgroundColor: theme.base }}>
    {hideTitle ? null : <Text accessibilityRole="header" aria-level={1} style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>{m.title}</Text>}
    <Card theme={theme} title={m.milestonesTitle}>
      {m.milestonesEmpty ? <Line theme={theme}>{m.milestonesEmpty}</Line>
        : <View role="list">{m.milestones.map(x => <View role="listitem" key={x.key}><Line theme={theme} strong>{x.line}</Line></View>)}</View>}
    </Card>
    <Card theme={theme} title={m.dashboardTitle}>
      {m.insights.map(i => <View key={i.kind}><Line theme={theme} strong>{i.title}</Line><Line theme={theme}>{i.body}</Line></View>)}
      {m.waiting.map(w => <Line theme={theme} key={w}>{w}</Line>)}
      {m.issues.map(w => <Line theme={theme} key={w}>{w}</Line>)}
    </Card>
    <Card theme={theme} title={m.estimateTitle}>
      <Line theme={theme}>{m.inputs[0]}</Line>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {step('Fewer minutes saved per class', '−', -1)}
        {step('More minutes saved per class', '+', 1)}
      </View>
      <Line theme={theme}>{m.inputs[1]}</Line>
      <Text aria-live="polite" style={{ color: theme.text, fontSize: 13, lineHeight: 18, fontWeight: '700' }}>{m.estimate.text}</Text>
    </Card>
  </View>;
}
