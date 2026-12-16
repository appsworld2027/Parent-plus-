// 10.14 (P163): "How your page is doing" (V4+ page insights) entry + screen, behind the shared personalisedSpace flag. Counts only.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PAGE_STATS_SUBTITLE, PAGE_STATS_TITLE, PageStatsLive } from '../../analytics/ui';
import type { PageStatsClient } from '../../analytics';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { useSpaceFlag } from './SpaceFlag';

export { PAGE_STATS_TITLE };
export function SpacePageStatsEntry({ onOpen }: { onOpen: () => void }) {
  const flag = useSpaceFlag();
  if (!flag.ready || !flag.enabled) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={PAGE_STATS_TITLE} onPress={onOpen} style={({ pressed }) => [s.row, pressed && { opacity: 0.75 }]}>
    <View style={s.grow}><Text style={s.title}>{PAGE_STATS_TITLE}</Text><Text style={s.sub}>{PAGE_STATS_SUBTITLE}</Text></View><Text style={s.chev}>›</Text>
  </Pressable>;
}
export function PageStatsHost({ client, today }: { client: PageStatsClient; today: string }) {
  const flag = useSpaceFlag();
  return flag.ready && flag.enabled ? <PageStatsLive client={client} today={today} /> : null;
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.raised },
  grow: { flex: 1, gap: 2 }, title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, sub: { color: c.muted, fontSize: 12.5, lineHeight: 18 }, chev: { color: c.muted, fontSize: 20, fontWeight: '700' },
});
