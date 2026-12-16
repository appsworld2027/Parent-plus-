// W2.2 next-class card (requirement 3.04): "Your next class", day · time · batch, the plan title, and "Peek at your plan".
// With no class scheduled the card says "Add your class days to see your next plan".
import React from 'react';
import { View } from 'react-native';
import { Text } from '../ui/Typography';
import { Body, CardShell, Title, WordBreak, spoken, type CardViewProps } from './cardParts';

export function NextClassCard({ card, theme, onAction }: CardViewProps) {
  const planned = card.action?.type === 'open:plan';
  return <CardShell theme={theme} label={planned ? spoken('Your next class', card.title, card.description) : spoken(card.title, card.description)} onPress={card.action ? () => onAction(card.action!) : undefined}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {planned ? <Text testID="next-class-calendar" accessible={false} style={{ color: theme.accent, fontSize: 16 }}>▦</Text> : null}
      <View style={{ flex: 1 }}><Title theme={theme}>{planned ? 'Your next class' : card.title}</Title></View>
      {planned ? <Text testID="next-class-arrow" accessible={false} style={{ color: theme.accent, fontSize: 16, fontWeight: '800' }}>→</Text> : null}
    </View>
    {planned ? <Body theme={theme}>{card.title}</Body> : null}
    {planned ? <WordBreak /> : null}
    {card.description ? <Body theme={theme}>{card.description}</Body> : null}
  </CardShell>;
}
