// 10.14 (P163): "How your page is doing" for the coach. Aggregate counts from pageStats only (no visitor identity exists in the data).
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { loadPageStats, type PageStatsClient } from './service';
import type { PageStats } from './pageStats';

export const PAGE_STATS_TITLE = 'How your page is doing';
export const PAGE_STATS_SUBTITLE = 'Visits and questions in the last 28 days';
export function PageStatsView({ state }: { state: 'loading' | 'error' | PageStats }) {
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>{PAGE_STATS_TITLE}</Text>
    {state === 'loading' ? <Text style={s.body}>Loading…</Text>
      : state === 'error' ? <Text style={s.body}>Your page numbers could not load. Check your connection and try again.</Text>
      : !state.visible ? <Text style={s.body}>No visits yet. Numbers appear here once parents open your page.</Text>
      : <>{state.lines.map((l, i) => <Text key={i} style={s.body}>{l}</Text>)}<Text style={s.hint}>Counts only. Nobody's name or phone is stored here.</Text></>}
  </View>;
}
export function PageStatsLive({ client, today }: { client: PageStatsClient; today: string }) {
  const [state, setState] = useState<'loading' | 'error' | PageStats>('loading');
  useEffect(() => { let alive = true; loadPageStats(client, today).then(r => { if (alive) setState(r.ok ? r.stats : 'error'); }).catch(() => { if (alive) setState('error'); }); return () => { alive = false; }; }, [client, today]);
  return <PageStatsView state={state} />;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 14, padding: 16, gap: 8, borderWidth: 1, borderColor: c.border }, title: { color: c.white, fontSize: 15, fontWeight: '700' }, body: { color: c.text, fontSize: 14, lineHeight: 21 }, hint: { color: c.muted, fontSize: 12.5 } });
