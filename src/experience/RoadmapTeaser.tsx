// W2.2 monthly roadmap teaser (requirement 3.06). FB19 C15: no kicker, no "A month of ..." line, no description, no artwork:
// just "Explore your next 4 weeks" and an arrow that opens the roadmap. "Not now" / "Show fewer like this" stay (3.13).
import React from 'react';
import { View } from 'react-native';
import { Text } from '../ui/Typography';
import { CardShell, Title, notNowFor, type CardViewProps } from './cardParts';

export function RoadmapTeaser({ card, theme, onAction, onDismiss, onFewer }: CardViewProps) {
  return <CardShell theme={theme} label={card.title} onPress={card.action ? () => onAction(card.action!) : undefined}
    notNow={notNowFor({ card, onDismiss, onFewer })}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}><Title theme={theme}>{card.title}</Title></View>
      <Text testID="roadmap-arrow" accessible={false} style={{ color: theme.accent, fontSize: 18, fontWeight: '800' }}>→</Text>
    </View>
  </CardShell>;
}
