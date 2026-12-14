// Requirements 6.02–6.10 (UI): one idea "to consider" with its evidence from the coach's own data; the trial idea shows its
// plan (6.05); "Turn into a batch draft" hands the pre-filled draft to the add-batch form (6.10) and saves nothing.
// Copy comes from the engine, which already drops any idea that fails copyClaimError (fail closed).
import React from 'react';
import { View } from 'react-native';
import type { CoachTheme } from '../identity';
import { toBatchDraft } from './opportunities';
import type { BatchDraft, Opportunity, TrialConcept } from './types';
import { Body, Button, Card, Heading } from './Parts';

export type OpportunityCardProps = {
  opportunity: Opportunity; theme: CoachTheme; trial?: TrialConcept | null; typicalMinutes?: number;
  onTurnIntoBatch: (draft: BatchDraft) => void;
};

export function OpportunityCard({ opportunity: o, theme, trial, typicalMinutes, onTurnIntoBatch }: OpportunityCardProps) {
  const isTrial = o.kind === 'trial' && trial;
  return <Card theme={theme}>
    <Heading theme={theme}>{isTrial ? `Trial class · ${trial.minutes} minutes` : o.title}</Heading>
    <Body theme={theme}>{`${isTrial ? 'Trial class' : o.note} · ${o.label}`}</Body>
    {isTrial ? <View style={{ gap: 2 }}>
      {trial.stages.map(s => <View key={`${s.kind}-${s.title}`}><Body theme={theme} strong>{`${s.title} · ${s.minutes} min`}</Body></View>)}
      {!trial.specific ? <Body theme={theme}>Add the age band and equipment to see specific exercises.</Body> : null}
      {trial.safetyNote ? <Body theme={theme} strong>{trial.safetyNote}</Body> : null}
    </View> : null}
    <Body theme={theme}>{`Why this idea: ${o.evidence}`}</Body>
    {o.draft ? <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
      <Button theme={theme} quiet label={`Turn into a batch draft: ${o.title}`} text="Turn into a batch draft"
        onPress={() => onTurnIntoBatch(toBatchDraft(o, { typicalMinutes }))} />
    </View> : null}
  </Card>;
}
