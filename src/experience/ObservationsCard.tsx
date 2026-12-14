// W2.2 coaching insight card (requirement 3.09): one-line schedule observation (at most two on Today, capped by the registry);
// opens the insights screen.
import React from 'react';
import { Body, CardShell, Eyebrow, Title, type CardViewProps } from './cardParts';

export function ObservationsCard({ card, theme, onAction, onDismiss }: CardViewProps) {
  return <CardShell theme={theme} label={card.title} onPress={card.action ? () => onAction(card.action!) : undefined}
    notNow={onDismiss ? { label: `Not now: ${card.title}`, onPress: () => onDismiss(card.type) } : undefined}>
    <Eyebrow theme={theme}>OBSERVATION</Eyebrow>
    <Title theme={theme}>{card.title}</Title>
    {card.description ? <Body theme={theme}>{card.description}</Body> : null}
  </CardShell>;
}
