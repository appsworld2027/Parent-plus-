// W2.2 coaching glance teaser (M5): "A little look at your coaching world" opens the insights screen. Facts from the real
// schedule only; the numbers live on the insights screen, not on Today.
import React from 'react';
import { Body, CardShell, Title, type CardViewProps } from './cardParts';

export function GlanceCard({ card, theme, onAction }: CardViewProps) {
  return <CardShell theme={theme} label={card.title} onPress={card.action ? () => onAction(card.action!) : undefined}>
    <Title theme={theme}>{card.title}</Title>
    {card.description ? <Body theme={theme}>{card.description}</Body> : null}
  </CardShell>;
}
