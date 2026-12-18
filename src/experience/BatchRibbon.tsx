// FB18 B: the blue batch ribbon at the very top of home once a batch exists (replaces the next-class card).
// "<Batch> batch" with its next class when known, and Open, which routes to that batch's details (lane D's screen).
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { TAP } from './cardParts';
import type { BatchRibbon as Ribbon } from './types';

const RIBBON_BLUE = '#2F6FD6';
export const ribbonTitle = (name: string) => (/batch\s*$/i.test(name.trim()) ? name.trim() : `${name.trim()} batch`);
export function BatchRibbonBar({ ribbon, onOpen }: { ribbon: Ribbon; onOpen: (batchId: string) => void }) {
  const title = ribbonTitle(ribbon.name);
  return <Pressable testID="batch-ribbon" accessibilityRole="button" accessibilityLabel={`${title}. Open`} onPress={() => onOpen(ribbon.batchId)}
    style={{ minHeight: TAP, marginTop: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: v4.radius.card, backgroundColor: RIBBON_BLUE, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ flex: 1 }}>
      <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>{title}</Text>
      {ribbon.nextLabel ? <Text style={{ color: '#FFFFFF', fontSize: 12.5 }}>{ribbon.nextLabel}</Text> : null}
    </View>
    <Text accessible={false} style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Open →</Text>
  </Pressable>;
}
