// W4 Growth studio (requirements 6.01–6.10; V4+ prototype route 'growth', "Imagine the possibilities"). Optional ideas
// "to consider" from the coach's expertise pack and free blocks in their own schedule (P4, P7); never demand. Behind the
// personalisedSpace flag: the caller passes `enabled` from personalisedSpaceEnabled(); off renders nothing (V4 unchanged).
// Data: Growth Engine only (freeWindows, opportunities, trialConcept, onlineNotSuggested). No IO, no clock: the caller
// passes `month`.
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { AgeBand, ExpertisePack } from '../curriculum';
import type { CoachTheme } from '../identity';
import type { ScheduleInput } from '../insights';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { freeWindows } from './freeWindows';
import { onlineNotSuggested, opportunities, trialConcept } from './opportunities';
import type { BatchDraft } from './types';
import { FreeWindows } from './FreeWindows';
import { OpportunityCard } from './OpportunityCard';
import { Body, Card, Eyebrow, Heading, TAP } from './Parts';

export type GrowthStudioProps = {
  enabled: boolean; pack: ExpertisePack; schedule: ScheduleInput; theme: CoachTheme;
  month?: number; ageBand?: AgeBand; equipment?: string[]; typicalMinutes?: number;
  onTurnIntoBatch: (draft: BatchDraft) => void; onOpenSimulator: () => void;
};

export function GrowthStudio({ enabled, pack, schedule, theme, month, ageBand, equipment, typicalMinutes, onTurnIntoBatch, onOpenSimulator }: GrowthStudioProps) {
  const data = useMemo(() => {
    if (!enabled) return null;
    const windows = freeWindows(schedule);
    return { windows, ideas: opportunities(pack, windows, { month, ageBand, equipment }), trial: trialConcept(pack, { ageBand, equipment }), notOnline: onlineNotSuggested(pack) };
  }, [enabled, pack, schedule, month, ageBand, equipment]);
  if (!data) return null;
  const sim = 'What could your classes look like?';
  return <View accessibilityLabel="Growth studio" style={{ paddingHorizontal: v4.space.gutter, paddingBottom: 24 }}>
    <Heading theme={theme} size={20}>Imagine the possibilities</Heading>
    <Card theme={theme} raised>
      <Eyebrow theme={theme}>SOMETHING TO CONSIDER</Eyebrow>
      <Heading theme={theme} size={24}>Something new to teach.</Heading>
      <Body theme={theme}>Ideas to explore at your own pace.</Body>
    </Card>
    <FreeWindows windows={data.windows} theme={theme} />
    {data.ideas.map(o => <OpportunityCard key={o.id} opportunity={o} theme={theme} trial={o.kind === 'trial' ? data.trial : null} typicalMinutes={typicalMinutes} onTurnIntoBatch={onTurnIntoBatch} />)}
    {data.notOnline ? <Card theme={theme}><Body theme={theme}>{data.notOnline}</Body></Card> : null}
    <View style={{ borderRadius: v4.radius.card, marginTop: 10, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.raised }}>
      <Pressable accessibilityRole="button" aria-label={`${sim} Explore a simple scenario`} onPress={onOpenSimulator} style={{ minHeight: TAP, padding: 14, gap: 4, backgroundColor: 'transparent' }}>
        <Text style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>{sim}</Text>
        <Text style={{ color: theme.muted, fontSize: 13 }}>Explore a simple scenario</Text>
      </Pressable>
    </View>
  </View>;
}
