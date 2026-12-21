// W2.2 shared card parts for the personalised Today (MODULE-CONTRACTS module 19). Presentation only: no data access, no rules.
// Colours come from the coach's theme (CoachTheme: V4 foundation + pack accent, contrast measured ≥ 4.5:1 in theme.test.ts);
// every tap target is at least 44 px high and labelled (accessibility rule, BUILD-PLAN W2).
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { CARD_STATES, type CardStateKind } from './cardStates';
import type { ApprovedAction, CardType, ExperienceCard } from './types';

// WordBreak sits between the text blocks of one control: browsers join the text of separate blocks with nothing between them, and axe then reads "MINTexture" as one word that no label can contain (label-content-name-mismatch). It takes no space on screen and adds no words for a screen reader. (A trailing or leading space inside the text itself would break the anchored e2e text selectors.)
export const WordBreak = () => <Text accessible={false} style={{ position: 'absolute', fontSize: 0, lineHeight: 0, height: 0 }}>{' '}</Text>;
// Label in Name (WCAG 2.5.3): a button that shows an eyebrow or lead-in before its title names ALL the text it shows, in reading order.
export const spoken = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join('. ');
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

export type NotNow = { label: string; onPress: () => void; text?: string; fewer?: { label: string; onPress: () => void } };
// 3.13: "Not now" (7 days) and, when the app can store it, "Show fewer like this" (30 days) for a discovery card.
export const notNowFor = ({ card, onDismiss, onFewer }: Pick<CardViewProps, 'card' | 'onDismiss' | 'onFewer'>): NotNow | undefined =>
  onDismiss ? { label: `Not now: ${card.title}`, onPress: () => onDismiss(card.type),
    ...(onFewer ? { fewer: { label: `Show fewer like this: ${card.title}`, onPress: () => onFewer(card.type) } } : {}) } : undefined;

// FB19 C14: the green "+" on an "add" card (class days, students). It looks like a button but is only the picture of one: the whole
// card is the one real button (no button inside a button), so a tap anywhere starts the activity. It glows when the pointer is over
// the card, while it is pressed and while it has keyboard focus. Hidden from screen readers (the card's label already says what it does).
export const PLUS_GREEN = '#2ECC71';
export const plusGlow = (on: boolean) => ({ backgroundColor: on ? '#4BE08A' : PLUS_GREEN, shadowColor: PLUS_GREEN, shadowOpacity: on ? 0.95 : 0.35, shadowRadius: on ? 14 : 6, shadowOffset: { width: 0, height: 0 }, ...({ boxShadow: on ? `0 0 16px 5px ${PLUS_GREEN}` : `0 0 6px 1px ${PLUS_GREEN}55` } as object) });
export function PlusGlyph({ glow }: { glow: boolean }) {
  return <View testID="plus-glyph" {...({ dataSet: { glow: glow ? 'on' : 'off' } } as object)} aria-hidden accessible={false} importantForAccessibility="no-hide-descendants"
    style={[{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, plusGlow(glow)]}>
    <Text accessible={false} style={{ color: '#06210F', fontSize: 28, lineHeight: 30, fontWeight: '800' }}>+</Text>
  </View>;
}

// One card: the main area is one button (label = what it opens); optional "Not now" sits beside it, never inside.
export function CardShell({ theme, label, onPress, art, children, notNow, tint, plus }: {
  theme: CoachTheme; label: string; onPress?: () => void; art?: React.ReactNode; children: React.ReactNode; notNow?: NotNow; tint?: string;
  plus?: boolean; // FB19 C14: show the glowing green "+" in place of the artwork
}) {
  const [glow, setGlow] = useState(false);
  const on = () => setGlow(true), off = () => setGlow(false);
  return <View style={{ borderRadius: v4.radius.card, marginTop: 10, backgroundColor: tint ?? theme.surface, borderWidth: 1, borderColor: theme.raised, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={!onPress}
      {...(plus ? { onHoverIn: on, onHoverOut: off, onPressIn: on, onPressOut: off, onFocus: on, onBlur: off } : {})}
      style={{ minHeight: TAP, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>{children}</View>
      {plus ? <PlusGlyph glow={glow} /> : art}
    </Pressable>
    {notNow && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={notNow.label} onPress={notNow.onPress}
        style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 10, justifyContent: 'center' }}>
        <View testID="card-pill-action" style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: theme.raised }}>
          <Text style={{ color: theme.muted, fontSize: 12.5, fontWeight: '700' }}>{notNow.text ?? 'Not now'}</Text>
        </View>
      </Pressable>
      {notNow.fewer && <Pressable accessibilityRole="button" accessibilityLabel={notNow.fewer.label} onPress={notNow.fewer.onPress}
        style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 14, justifyContent: 'center' }}>
        <Text style={{ color: theme.muted, fontSize: 12.5, fontWeight: '700' }}>Show fewer like this</Text>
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
