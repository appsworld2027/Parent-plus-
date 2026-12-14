// W2.2 personal page teaser (requirement 3.07): "Your own page" opens the page preview (private draft or shared page).
import React from 'react';
import { Body, CardShell, Title, type CardViewProps } from './cardParts';

export function PageTeaser({ card, theme, art, onAction, onDismiss }: CardViewProps) {
  return <CardShell theme={theme} label={card.title} onPress={card.action ? () => onAction(card.action!) : undefined}
    art={card.artworkKey && art ? art(card.artworkKey, 56) : undefined}
    notNow={onDismiss ? { label: `Not now: ${card.title}`, onPress: () => onDismiss(card.type) } : undefined}>
    <Title theme={theme}>{card.title}</Title>
    {card.description ? <Body theme={theme}>{card.description}</Body> : null}
  </CardShell>;
}
