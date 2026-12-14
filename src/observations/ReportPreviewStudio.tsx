// V4+ progress report preview (W4 lane L11; requirement 14.07). Built only from L4's sampleCardPreview: clearly made-up
// records, labelled "Sample", no child or record input, no approve or send control (a sample can never reach a family).
// Behind the personalisedSpace flag (off → renders nothing).
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { personalisedSpaceEnabled, spaceEnv, type SpaceFlagInput } from '../space';
import { sampleCardPreview, SAMPLE_LABEL } from '../reports/childCard';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';

export type ReportPreviewStudioProps = { flag?: SpaceFlagInput; month: string; academy: string; areas: string[]; timezone?: string };

export function ReportPreviewStudio({ flag, month, academy, areas, timezone }: ReportPreviewStudioProps) {
  const enabled = personalisedSpaceEnabled(flag ?? { env: spaceEnv(), prefs: null });
  const preview = useMemo(() => enabled ? sampleCardPreview({ month, academy, areas, timezone }) : null, [enabled, month, academy, areas, timezone]);
  if (!preview) return null;
  return <View style={s.card}>
    <View style={s.head}>
      <Text accessibilityRole="header" style={s.h3}>Progress report preview</Text>
      <View accessibilityLabel={SAMPLE_LABEL} style={s.badge}><Text style={s.badgeText}>{SAMPLE_LABEL}</Text></View>
    </View>
    {preview.card.report.text.split('\n').filter(Boolean).map((line, i) => <Text key={`${i}-${line}`} style={s.body}>{line}</Text>)}
    <Text style={s.small}>Made-up records to show the layout. A sample can never be approved or sent to a family.</Text>
  </View>;
}

const s = StyleSheet.create({
  card: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  h3: { fontSize: 15, fontWeight: '800', color: c.text }, body: { fontSize: 14, lineHeight: 20, color: c.text }, small: { fontSize: 12.5, lineHeight: 18, color: c.muted },
  badge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99, backgroundColor: c.sun }, badgeText: { fontSize: 12, fontWeight: '800', color: '#102030' },
});
