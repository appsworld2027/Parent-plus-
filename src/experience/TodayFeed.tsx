// W2.2 / W2.3 personalised Today (MODULE-CONTRACTS module 19): urgent class work above the hero (3.14), then the stage hero,
// then the composed cards. Renders only registered card types through this component registry; anything else is dropped
// (cards are data, never executable UI). Taps resolve to ApprovedAction only.
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { PossibilitiesTeaserCard } from '../insights/ui';
import { CardState, TAP, type ArtRenderer, type CardViewProps } from './cardParts';
import { DEGRADED_CARD } from './cardStates';
import { GlanceCard } from './GlanceCard';
import { FirstBatchCard } from './FirstBatchCard';
import { SimpleCard } from './JourneyCards';
import { NextClassCard } from './NextClassCard';
import { ObservationsCard } from './ObservationsCard';
import { PageTeaser } from './PageTeaser';
import { PersonalHero } from './PersonalHero';
import { BatchRibbonBar } from './BatchRibbon';
import { SUGGESTED_ACTIVITY_LABEL, suggestedActivity, withoutSuggestion } from './suggestion';
import { RoadmapTeaser } from './RoadmapTeaser';
import { TryThisCard } from './TryThisCard';
import type { CoachTheme } from '../identity';
import type { ApprovedAction, CardType, Feed, OperationalKind } from './types';

export const CARD_VIEWS: Partial<Record<CardType, (p: CardViewProps) => React.ReactElement | null>> = {
  celebration: FirstBatchCard, welcomeBack: SimpleCard, nextClass: NextClassCard, travel: SimpleCard, progress: SimpleCard,
  tryThis: TryThisCard, roadmap: RoadmapTeaser, addStudents: SimpleCard, students: SimpleCard, page: PageTeaser, team: SimpleCard,
  glance: GlanceCard, insight: ObservationsCard, starter: SimpleCard, identity: SimpleCard, // 3.08 "Made for you to share"
  possibilities: PossibilitiesTeaserCard, // 3.10 "Something to consider" → Growth studio (L13 #492; L12 view #473, D-V4P-L12-04)
};

export type TodayFeedProps = {
  feed: Feed; onAction: (a: ApprovedAction) => void; onDismiss?: (type: CardType) => void; onFewer?: (type: CardType) => void; onOpenCard?: (type: CardType) => void; onUrgent?: (kind: OperationalKind) => void;
  art?: ArtRenderer; plain?: boolean; onRetry?: () => void;
  onMakeItYours?: () => void; // W2.5 entry to the persona settings (shown only when the app can open them)
  profileSaved?: boolean; // FB18 B: after Save the button is gone for good and a pencil at the top of home opens the same screen
};

// VIS-04 #1 / 3.14: one plain line saying why, no child content.
const URGENT_WHY: Record<string, string> = { attendance_unmarked: 'Your class has finished', update_held: 'Review and send when you are ready', fee_overdue: 'See who has not paid' };
export function TodayFeed({ feed, onAction, onDismiss, onFewer, onOpenCard, onUrgent, art, plain, onRetry, onMakeItYours, profileSaved }: TodayFeedProps) {
  const theme = feed.theme;
  const keyed: ArtRenderer | undefined = art && !plain ? art : undefined;
  const suggestion = suggestedActivity(feed);
  const showPencil = !!onMakeItYours && !!profileSaved;
  return <View testID="personal-today">
    {suggestion || showPencil ? <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 6 }}>
      {suggestion?.action ? <Pressable testID="suggested-activity" accessibilityRole="button" accessibilityLabel={`${SUGGESTED_ACTIVITY_LABEL}: ${suggestion.title}`} onPress={() => { try { onOpenCard?.('tryThis'); } catch { /* tracking never blocks a tap */ } onAction(suggestion.action!); }}
        style={{ minHeight: TAP, justifyContent: 'center' }}>
        <View style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: theme.raised }}><Text style={{ color: theme.accent, fontSize: 12.5, fontWeight: '800' }}>💡 {SUGGESTED_ACTIVITY_LABEL}</Text></View>
      </Pressable> : null}
      {showPencil ? <Pressable testID="edit-profile-pencil" accessibilityRole="button" accessibilityLabel="Edit your profile" onPress={onMakeItYours}
        style={{ minHeight: TAP, minWidth: TAP, alignItems: 'center', justifyContent: 'center' }}><Text accessible={false} style={{ color: theme.accent, fontSize: 18 }}>✎</Text></Pressable> : null}
    </View> : null}
    {feed.ribbon ? <BatchRibbonBar ribbon={feed.ribbon} onOpen={batchId => { try { onOpenCard?.('nextClass'); } catch { /* tracking never blocks a tap */ } onAction({ type: 'open:roadmap', batchId }); }} /> : null}
    {feed.urgent.map(u => <Pressable key={u.kind} accessibilityRole="button" accessibilityLabel={u.title} onPress={() => onUrgent?.(u.kind)}
      style={{ minHeight: TAP, marginTop: 10, padding: 14, borderRadius: v4.radius.card, borderWidth: 1, borderColor: '#F2D58A', backgroundColor: '#2A2A22', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text accessible={false} style={{ color: '#F2D58A', fontSize: 18 }}>⚠</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontSize: 14.5, fontWeight: '800' }}>{u.title}</Text>
        {URGENT_WHY[u.kind] ? <Text style={{ color: theme.muted, fontSize: 12.5, marginTop: 2 }}>{URGENT_WHY[u.kind]}</Text> : null}
      </View>
      <Text accessible={false} style={{ color: '#F2D58A', fontSize: 18 }}>→</Text>
    </Pressable>)}
    <PersonalHero stage={feed.stage} theme={theme} pack={feed.primary} art={keyed} plain={plain} onAction={onAction} onMakeItYours={onMakeItYours && !profileSaved ? onMakeItYours : undefined} />
    {withoutSuggestion(feed.sections).filter(card => !(feed.ribbon && card.type === 'nextClass' && card.action?.type === 'open:plan')).map(card => {
      const View_ = CARD_VIEWS[card.type];
      return View_ ? <View_ key={card.id} card={card} theme={theme} art={keyed} onAction={a => { try { onOpenCard?.(card.type); } catch { /* tracking never blocks a tap */ } onAction(a); }} onDismiss={onDismiss} onFewer={onFewer} /> : null;
    })}
    {/* QA M2: a failed card or source shows its error state; an empty source its empty state (never silence). */}
    {[...new Set([...feed.skipped.map(x => x.type), ...feed.degraded.map(d => DEGRADED_CARD[d]).filter(Boolean)])].map(type =>
      <CardState key={`error-${type}`} type={type} state="error" theme={theme} onRetry={onRetry} />)}
    {feed.empty.map(type => <CardState key={`empty-${type}`} type={type} state="empty" theme={theme} />)}
  </View>;
}

// QA M2: the whole personalised Today while loading (skeleton hero and the first cards) and when the load failed.
export function TodayFeedLoading({ theme }: { theme: CoachTheme }) {
  return <View testID="personal-today-loading" aria-busy accessibilityLabel="Loading your personal Today">
    <View style={{ borderRadius: v4.radius.card, marginTop: 10, height: 150, backgroundColor: theme.raised }} />
    {(['nextClass', 'tryThis', 'roadmap'] as const).map(t => <CardState key={t} type={t} state="loading" theme={theme} />)}
  </View>;
}
export function TodayFeedError({ theme, onRetry }: { theme: CoachTheme; onRetry: () => void }) {
  return <View testID="personal-today-error" style={{ borderRadius: v4.radius.card, marginTop: 10, padding: 14, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.raised, gap: 6 }}>
    <Text accessibilityRole="alert" style={{ color: theme.text, fontSize: 13.5, lineHeight: 19 }}>Your personal Today could not load. Your classes below still work.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Try again: personal Today" onPress={onRetry} style={{ minHeight: TAP, minWidth: TAP, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ color: theme.accent, fontSize: 13.5, fontWeight: '800' }}>Try again</Text>
    </Pressable>
  </View>;
}
