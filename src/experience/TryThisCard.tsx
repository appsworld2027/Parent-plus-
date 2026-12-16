// W2.2 Try This Today (requirement 3.05): today's idea with its duration, an activity illustration keyed by pack (2.06),
// and "Not now" (hidden 7 days, 3.13).
import React from 'react';
import { Body, CardShell, Eyebrow, Title, notNowFor, spoken, type CardViewProps } from './cardParts';

export function TryThisCard({ card, theme, art, onAction, onDismiss, onFewer }: CardViewProps) {
  const eyebrow = `TRY THIS TODAY${card.description ? ` · ${card.description.toUpperCase()}` : ''}`;
  return <CardShell theme={theme} label={spoken(eyebrow, card.title, 'Something new for your next class.')} onPress={card.action ? () => onAction(card.action!) : undefined}
    art={card.artworkKey && art ? art(card.artworkKey, 76) : undefined}
    notNow={notNowFor({ card, onDismiss, onFewer })}>
    <Eyebrow theme={theme} spaced>{eyebrow}</Eyebrow>
    <Title theme={theme} big spaced>{card.title}</Title>
    <Body theme={theme}>Something new for your next class.</Body>
  </CardShell>;
}
