// VIS-04 #4 / 3.01: the first-batch card the V4+ prototype shows right after the first batch is created: an accent-bordered
// highlight with "FIRST BATCH CREATED", the headline, one honest line and a small "Got it" pill. The composer decides WHEN it
// appears (registry.ts: lifecycle new, retired once a class is under way or taught); this file only draws it. No child data.
import React from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { Body, CardState, Eyebrow, TAP, Title, WordBreak, spoken, type CardViewProps } from './cardParts';
import type { CardStateKind } from './cardStates';

export function FirstBatchCard({ card, theme, onAction, onDismiss }: CardViewProps) {
  // "Got it" is offered only when the app can store it; without it there is nothing that could fail silently.
  return <View role="region" accessibilityLabel={`First batch created: ${card.title}`} testID="first-batch-card"
    style={{ borderRadius: v4.radius.card, marginTop: 10, backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.accent, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={spoken('FIRST BATCH CREATED', card.title, card.description)} disabled={!card.action} onPress={card.action ? () => onAction(card.action!) : undefined}
      style={{ minHeight: TAP, padding: 14, gap: 4 }}>
      <Eyebrow theme={theme}>FIRST BATCH CREATED</Eyebrow>
      <WordBreak />
      <Title theme={theme}>{card.title}</Title>
      <WordBreak />
      {card.description ? <Body theme={theme}>{card.description}</Body> : null}
    </Pressable>
    {onDismiss ? <View style={{ flexDirection: 'row' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Got it" onPress={() => onDismiss(card.type)}
        style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 10, justifyContent: 'center' }}>
        <View testID="card-pill-action" style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: theme.raised }}>
          <Text style={{ color: theme.muted, fontSize: 12.5, fontWeight: '700' }}>Got it</Text>
        </View>
      </Pressable>
    </View> : null}
  </View>;
}

// Loading, empty and error copy comes from CARD_STATES.celebration (honest; an error never blames the coach).
export function FirstBatchCardState({ state, theme, onRetry }: { state: CardStateKind; theme: CoachTheme; onRetry?: () => void }) {
  return <CardState type="celebration" state={state} theme={theme} onRetry={onRetry} />;
}
