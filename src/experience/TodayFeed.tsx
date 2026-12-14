// W2.2 / W2.3 personalised Today (MODULE-CONTRACTS module 19): urgent class work above the hero (3.14), then the stage hero,
// then the composed cards. Renders only registered card types through this component registry; anything else is dropped
// (cards are data, never executable UI). Taps resolve to ApprovedAction only.
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { TAP, type ArtRenderer, type CardViewProps } from './cardParts';
import { GlanceCard } from './GlanceCard';
import { CelebrationCard, SimpleCard } from './JourneyCards';
import { NextClassCard } from './NextClassCard';
import { ObservationsCard } from './ObservationsCard';
import { PageTeaser } from './PageTeaser';
import { PersonalHero } from './PersonalHero';
import { RoadmapTeaser } from './RoadmapTeaser';
import { TryThisCard } from './TryThisCard';
import type { ApprovedAction, CardType, Feed, OperationalKind } from './types';

export const CARD_VIEWS: Partial<Record<CardType, (p: CardViewProps) => React.ReactElement | null>> = {
  celebration: CelebrationCard, welcomeBack: SimpleCard, nextClass: NextClassCard, travel: SimpleCard, progress: SimpleCard,
  tryThis: TryThisCard, roadmap: RoadmapTeaser, addStudents: SimpleCard, students: SimpleCard, page: PageTeaser, team: SimpleCard,
  glance: GlanceCard, insight: ObservationsCard, starter: SimpleCard,
};

export type TodayFeedProps = {
  feed: Feed; onAction: (a: ApprovedAction) => void; onDismiss?: (type: CardType) => void; onUrgent?: (kind: OperationalKind) => void;
  art?: ArtRenderer; plain?: boolean;
};

export function TodayFeed({ feed, onAction, onDismiss, onUrgent, art, plain }: TodayFeedProps) {
  const theme = feed.theme;
  const keyed: ArtRenderer | undefined = art && !plain ? art : undefined;
  return <View testID="personal-today">
    {feed.urgent.map(u => <Pressable key={u.kind} accessibilityRole="button" accessibilityLabel={u.title} onPress={() => onUrgent?.(u.kind)}
      style={{ minHeight: TAP, marginTop: 10, padding: 14, borderRadius: v4.radius.card, borderWidth: 1, borderColor: '#F2D58A', backgroundColor: '#2A2A22', justifyContent: 'center' }}>
      <Text style={{ color: theme.text, fontSize: 14.5, fontWeight: '800' }}>{u.title}</Text>
    </Pressable>)}
    <PersonalHero stage={feed.stage} theme={theme} pack={feed.primary} art={keyed} plain={plain} onAction={onAction} />
    {feed.sections.map(card => {
      const View_ = CARD_VIEWS[card.type];
      return View_ ? <View_ key={card.id} card={card} theme={theme} art={keyed} onAction={onAction} onDismiss={onDismiss} /> : null;
    })}
  </View>;
}
