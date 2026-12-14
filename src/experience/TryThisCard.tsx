// W2.2 Try This Today (requirement 3.05): today's idea with its duration, an activity illustration keyed by pack (2.06),
// and "Not now" (hidden 7 days, 3.13).
import React from 'react';
import { Body, CardShell, Eyebrow, Title, type CardViewProps } from './cardParts';

export function TryThisCard({ card, theme, art, onAction, onDismiss }: CardViewProps) {
  return <CardShell theme={theme} label={card.title} onPress={card.action ? () => onAction(card.action!) : undefined}
    art={card.artworkKey && art ? art(card.artworkKey, 76) : undefined}
    notNow={onDismiss ? { label: `Not now: ${card.title}`, onPress: () => onDismiss(card.type) } : undefined}>
    <Eyebrow theme={theme}>{`TRY THIS TODAY${card.description ? ` · ${card.description.toUpperCase()}` : ''}`}</Eyebrow>
    <Title theme={theme} big>{card.title}</Title>
    <Body theme={theme}>Something new for your next class.</Body>
  </CardShell>;
}
