import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { ClassMedia } from './model';
import { MAX_CLIP_SECONDS } from './portfolio';
// V7 W5-T2: one child's approved photos and reading clips. `items` must already come from portfolioFor (consent and approval checked there).
export function PortfolioCard({ name, items, resolve }: { name: string; items: ClassMedia[]; resolve: (items: ClassMedia[]) => Promise<Record<string, string>> }) {
  const [urls, setUrls] = useState<Record<string, string> | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => { let on = true; setUrls(null); setFailed(false); if (!items.length) return; resolve(items).then(u => { if (on) setUrls(u); }, () => { if (on) setFailed(true); }); return () => { on = false; }; }, [items, resolve]);
  return <View style={s.card}><Text style={s.title}>Portfolio: {name}</Text>
    {items.length === 0 && <Text style={s.body}>Nothing approved for {name} yet.</Text>}
    {failed && <Text accessibilityRole="alert" style={s.err}>The portfolio could not be opened. Check the connection and try again.</Text>}
    {!failed && urls && items.filter(i => urls[i.id]).map(i => <View key={i.id} {...({ dataSet: { item: i.id }, 'data-item': i.id } as object)} style={s.item}>{i.kind === 'photo' && <Image accessibilityLabel={`Photo of ${name}'s work`} source={{ uri: urls[i.id] }} style={s.img} />}<Text style={s.name}>{i.kind === 'video' ? `Reading clip (up to ${MAX_CLIP_SECONDS} seconds)` : 'Photo'}</Text><Text style={s.body}>{i.created_at.slice(0, 10)}</Text></View>)}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 8 }, title: { fontSize: 16, fontWeight: '800', color: c.text }, name: { fontSize: 14, fontWeight: '800', color: c.text }, body: { fontSize: 13, color: c.muted ?? c.text }, item: { gap: 2 }, img: { width: 160, height: 120, borderRadius: 10 }, err: { color: c.rose ?? '#b00', fontSize: 13 } });
