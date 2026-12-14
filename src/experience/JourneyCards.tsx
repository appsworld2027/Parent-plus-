// W2.12 lifecycle and coach-type cards (MODULE-CONTRACTS section 6): celebration, welcomeBack, progress, travel, team,
// students / addStudents and the fixed starter cards before the first batch. Copy comes from registry.ts / compose.ts.
import React from 'react';
import { Body, CardShell, Eyebrow, Title, type CardViewProps } from './cardParts';

const press = ({ card, onAction }: CardViewProps) => (card.action ? () => onAction(card.action!) : undefined);

// One-time "Look what you've set up" after the first batch (3.01); "Got it" hides it.
export function CelebrationCard(p: CardViewProps) {
  const { card, theme, onDismiss } = p;
  return <CardShell theme={theme} label={card.title} onPress={press(p)} notNow={onDismiss ? { label: 'Got it', text: 'Got it', onPress: () => onDismiss(card.type) } : undefined}>
    <Eyebrow theme={theme}>FIRST BATCH CREATED</Eyebrow>
    <Title theme={theme}>{card.title}</Title>
    {card.description ? <Body theme={theme}>{card.description}</Body> : null}
  </CardShell>;
}

// welcomeBack, progress, travel, team, students, addStudents, starter: a title, one line and one destination.
export function SimpleCard(p: CardViewProps) {
  const { card, theme, onDismiss } = p;
  const hideable = onDismiss && card.type !== 'starter' && card.type !== 'welcomeBack';
  return <CardShell theme={theme} label={card.title} onPress={press(p)}
    notNow={hideable ? { label: `Not now: ${card.title}`, onPress: () => onDismiss!(card.type) } : undefined}>
    <Title theme={theme}>{card.title}</Title>
    {card.description ? <Body theme={theme}>{card.description}</Body> : null}
  </CardShell>;
}
