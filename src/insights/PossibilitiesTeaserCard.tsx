// V4+ W4 lane L12: growth teaser card view for the personalised Today (requirement 3.10). Same shape as the other Today
// cards (CardViewProps): the main area is one labelled button that opens possibilities; "Not now" sits beside it. Tap
// targets ≥ 44 px; colours from the coach's theme (contrast measured ≥ 4.5:1 in src/identity). Optional growth only.
import React from 'react';
import { Pressable, View } from 'react-native';
import type { CardViewProps } from '../experience/ui';
import { Text } from '../ui/Typography';
import { possibilitiesTeaserView } from './teaser';

const TAP = 44;

export function PossibilitiesTeaserCard({ card, theme, onAction, onDismiss }: CardViewProps) {
  const v = possibilitiesTeaserView(card);
  return <View style={{ borderRadius: 16, marginTop: 10, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.raised, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" aria-label={v.label} onPress={() => onAction(v.action)} style={{ minHeight: TAP, padding: 14, gap: 4 }}>
      <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>{v.title}</Text>
      <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 18 }}>{v.body}</Text>
    </Pressable>
    {onDismiss ? <Pressable accessibilityRole="button" aria-label={v.notNow} onPress={() => onDismiss(card.type)}
      style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ color: theme.muted, fontSize: 13, fontWeight: '700' }}>{v.notNow}</Text>
    </Pressable> : null}
  </View>;
}
