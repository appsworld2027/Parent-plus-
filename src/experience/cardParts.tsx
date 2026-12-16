// W2.2 shared card parts for the personalised Today (MODULE-CONTRACTS module 19). Presentation only: no data access, no rules.
// Colours come from the coach's theme (CoachTheme: V4 foundation + pack accent, contrast measured ≥ 4.5:1 in theme.test.ts);
// every tap target is at least 44 px high and labelled (accessibility rule, BUILD-PLAN W2).
import React from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { CARD_STATES, type CardStateKind } from './cardStates';
import type { ApprovedAction, CardType, ExperienceCard } from './types';

export const TAP = v4.size.tap; // 44
// Renders an illustration for an artwork key `<pack>/<slot>`; the app passes the avatar library (src/identity/avatars).
export type ArtRenderer = (key: string, size: number) => React.ReactNode;
export type CardViewProps = {
  card: ExperienceCard; theme: CoachTheme; art?: ArtRenderer;
  onAction: (a: ApprovedAction) => void; onDismiss?: (type: CardType) => void;
  onFewer?: (type: CardType) => void; // 3.13 "Show fewer like this" (hides the card type for 30 days)
};

export function Eyebrow({ theme, children }: { theme: CoachTheme; children: React.ReactNode }) {
  return <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>{children}</Text>;
}
export function Title({ theme, children, big }: { theme: CoachTheme; children: React.ReactNode; big?: boolean }) {
  return <Text accessibilityRole="header" style={{ color: theme.text, fontSize: big ? 20 : 15, fontWeight: '800', lineHeight: big ? 25 : 20 }}>{children}</Text>;
}
export function Body({ theme, children }: { theme: CoachTheme; children: React.ReactNode }) {
  return <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 18 }}>{children}</Text>;
}

// VIS-01 #6, #15: the small secondary buttons are pills (the Pressable around them keeps the 44 px target).
function Pill({ theme, children }: { theme: CoachTheme; children: React.ReactNode }) {
  return <View style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: theme.raised }}>
    <Text style={{ color: theme.muted, fontSize: 12.5, fontWeight: '700' }}>{children}</Text>
  </View>;
}
export type NotNow = { label: string; onPress: () => void; text?: string; fewer?: { label: string; onPress: () => void } };
// 3.13: "Not now" (7 days) and, when the app can store it, "Show fewer like this" (30 days) for a discovery card.
export const notNowFor = ({ card, onDismiss, onFewer }: Pick<CardViewProps, 'card' | 'onDismiss' | 'onFewer'>): NotNow | undefined =>
  onDismiss ? { label: `Not now: ${card.title}`, onPress: () => onDismiss(card.type),
    ...(onFewer ? { fewer: { label: `Show fewer like this: ${card.title}`, onPress: () => onFewer(card.type) } } : {}) } : undefined;

// One card: the main area is one button (label = what it opens); optional "Not now" sits beside it, never inside.
export function CardShell({ theme, label, onPress, art, children, notNow, tint }: {
  theme: CoachTheme; label: string; onPress?: () => void; art?: React.ReactNode; children: React.ReactNode; notNow?: NotNow; tint?: string;
}) {
  return <View style={{ borderRadius: v4.radius.card, marginTop: 10, backgroundColor: tint ?? theme.surface, borderWidth: 1, borderColor: theme.raised, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={!onPress}
      style={{ minHeight: TAP, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>{children}</View>
      {art}
    </Pressable>
    {notNow && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={notNow.label} onPress={notNow.onPress}
        style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 14, justifyContent: 'center' }}>
        <Pill theme={theme}>{notNow.text ?? 'Not now'}</Pill>
      </Pressable>
      {notNow.fewer && <Pressable accessibilityRole="button" accessibilityLabel={notNow.fewer.label} onPress={notNow.fewer.onPress}
        style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 14, justifyContent: 'center' }}>
        <Pill theme={theme}>Show fewer like this</Pill>
      </Pressable>}
    </View>}
  </View>;
}

export function AccentButton({ theme, label, onPress }: { theme: CoachTheme; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ minHeight: TAP, borderRadius: v4.radius.button, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent }}>
    <Text style={{ color: theme.onAccent, fontSize: 13.5, fontWeight: '800' }}>{label}</Text>
  </Pressable>;
}

// QA M2: one card in its loading, empty or error state. Loading is marked busy; error offers "Try again" when the caller can.
export function CardState({ type, state, theme, onRetry }: { type: CardType; state: CardStateKind; theme: CoachTheme; onRetry?: () => void }) {
  const line = CARD_STATES[type]?.[state] ?? CARD_STATES.starter[state];
  return <View testID={`card-state-${state}`} accessibilityState={{ busy: state === 'loading' }} aria-busy={state === 'loading' ? true : undefined}
    style={{ borderRadius: v4.radius.card, marginTop: 10, padding: 14, minHeight: TAP, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.raised, gap: 6 }}>
    <Text accessibilityRole={state === 'error' ? 'alert' : undefined} style={{ color: theme.muted, fontSize: 13, lineHeight: 18 }}>{line}</Text>
    {state === 'error' && onRetry ? <Pressable accessibilityRole="button" accessibilityLabel={`Try again: ${line}`} onPress={onRetry}
      style={{ minHeight: TAP, minWidth: TAP, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ color: theme.accent, fontSize: 13, fontWeight: '800' }}>Try again</Text>
    </Pressable> : null}
  </View>;
}
