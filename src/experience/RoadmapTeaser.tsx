// W2.2 monthly roadmap teaser (requirement 3.06): "A month of <theme> awaits" opens the roadmap.
import React from 'react';
import { Text } from '../ui/Typography';
import { Body, CardShell, Eyebrow, Title, notNowFor, type CardViewProps } from './cardParts';

export function RoadmapTeaser({ card, theme, art, onAction, onDismiss, onFewer }: CardViewProps) {
  return <CardShell theme={theme} label={card.title} onPress={card.action ? () => onAction(card.action!) : undefined}
    art={card.artworkKey && art ? art(card.artworkKey, 56) : undefined}
    notNow={notNowFor({ card, onDismiss, onFewer })}>
    <Eyebrow theme={theme}>YOUR NEXT FOUR WEEKS</Eyebrow>
    <Title theme={theme}>{card.title}</Title>
    <Body theme={theme}>{card.description ?? 'Explore your four-week roadmap'}</Body>
    <Text testID="roadmap-arrow" accessible={false} style={{ color: theme.accent, fontSize: 16, fontWeight: '800' }}>→</Text>
  </CardShell>;
}
