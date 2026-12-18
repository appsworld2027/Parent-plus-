// W2.2 monthly roadmap teaser (requirement 3.06): "A month of <theme> awaits" opens the roadmap.
import React from 'react';
import { Text } from '../ui/Typography';
import { Body, CardShell, Eyebrow, Title, WordBreak, notNowFor, spoken, type CardViewProps } from './cardParts';

export function RoadmapTeaser({ card, theme, art, onAction, onDismiss, onFewer }: CardViewProps) {
  return <CardShell theme={theme} label={spoken('YOUR NEXT FOUR WEEKS', card.title, card.description ?? 'Explore your four-week roadmap')} onPress={card.action ? () => onAction(card.action!) : undefined}
    art={card.artworkKey && art ? art(card.artworkKey, 56) : undefined}
    notNow={notNowFor({ card, onDismiss, onFewer })}>
    <Eyebrow theme={theme}>YOUR NEXT FOUR WEEKS</Eyebrow>
    <WordBreak />
    <Title theme={theme}>{card.title}</Title>
    <WordBreak />
    <Body theme={theme}>{card.description ?? 'Explore your four-week roadmap'}</Body>
    <Text testID="roadmap-arrow" accessible={false} style={{ color: theme.accent, fontSize: 16, fontWeight: '800' }}>→</Text>
  </CardShell>;
}
