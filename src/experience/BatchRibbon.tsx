// FB18 B: the blue batch ribbon at the very top of home once a batch exists (replaces the next-class card).
// "<Batch> batch" and Open (that batch's details, lane D's screen). Under it, when a class is scheduled, one line with the
// next class and "Peek at your plan" so the plan stays one tap away (the old card is gone, its job is not).
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { TAP, WordBreak } from './cardParts';
import type { ApprovedAction, BatchRibbon as Ribbon } from './types';

const RIBBON_BLUE = '#2F6FD6';
const WHITE = '#FFFFFF';
export const ribbonTitle = (name: string) => (/batch\s*$/i.test(name.trim()) ? name.trim() : `${name.trim()} batch`);
export function BatchRibbonBar({ ribbon, onAction }: { ribbon: Ribbon; onAction: (a: ApprovedAction) => void }) {
  const title = ribbonTitle(ribbon.name);
  return <View testID="batch-ribbon" style={{ marginTop: 10, borderRadius: v4.radius.card, backgroundColor: RIBBON_BLUE, overflow: 'hidden' }}>
    <Pressable testID="batch-ribbon-open" accessibilityRole="button" accessibilityLabel={`${title}. Open`} onPress={() => onAction({ type: 'open:batch', batchId: ribbon.batchId })}
      style={{ minHeight: TAP, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ flex: 1, color: WHITE, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      <WordBreak />
      <Text accessible={false} style={{ color: WHITE, fontSize: 14, fontWeight: '800' }}>Open →</Text>
    </Pressable>
    {ribbon.nextLabel && ribbon.planSessionId ? <Pressable testID="batch-ribbon-plan" accessibilityRole="button" accessibilityLabel={`${ribbon.nextLabel}. Peek at your plan`}
      onPress={() => onAction({ type: 'open:plan', sessionId: ribbon.planSessionId! })}
      style={{ minHeight: TAP, paddingHorizontal: 14, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.35)' }}>
      <Text style={{ flex: 1, color: WHITE, fontSize: 12.5 }}>{ribbon.nextLabel}</Text>
      <WordBreak />
      <Text accessible={false} style={{ color: WHITE, fontSize: 12.5, fontWeight: '800' }}>Peek at your plan →</Text>
    </Pressable> : null}
  </View>;
}
