// W2.4 Try This screen: "Try this out" (V4+ prototype screen 09). Requirement 12.07 (Add to my next class) and the idea
// marks from the Activity Library engine. UI state only; the host stores marks (lane L3 savedItemsService after PR #447).
import React, { useState } from 'react';
import { View } from 'react-native';
import type { Activity, AgeBand, ExpertisePack } from '../curriculum';
import { markIdea, type IdeaHistory, type IdeaState } from '../teaching';
import { cardIdea, studioIdea } from './studio';
import { Alert, Btn, Card, Chip, Chips, H3, P, Screen, Small, Tag, Title } from './StudioParts';

export type TryThisScreenProps = {
  pack: ExpertisePack; coachId: string; date: string; history: IdeaHistory; ageBand?: AgeBand; equipment?: string[];
  onMark: (id: string, state: IdeaState) => void; onAddToNextClass: (idea: Activity) => void; onReset?: () => void; onBack?: () => void;
  onOpenSaved?: () => void; // 12.06: opens "Your saved ideas"
  notice?: string; // a storage message from the host (load or save failed)
  ideaId?: string; // VIS-06 (3.05): the idea on the Today card that opened this screen; shown first when it still fits
};
const TIMES = [5, 10, 20, 30] as const;
const MARKS: [string, IdeaState][] = [['Useful', 'useful'], ['Tried it', 'tried'], ['Not relevant', 'not_relevant']];

export function TryThisScreen(props: TryThisScreenProps) {
  const [time, setTime] = useState<(typeof TIMES)[number]>(30);
  const [history, setHistory] = useState<IdeaHistory>(props.history);
  // The idea is chosen from the history the screen opened with plus this visit's dismissals, so saving or marking an idea
  // keeps it on screen (marking it today would otherwise make the 14-day repeat rule pick another one).
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [base, setBase] = useState<IdeaHistory>(props.history);
  const pickFrom = dismissed.reduce((h, id) => markIdea(h, id, 'not_relevant', props.date), base);
  const safety = { ageBand: props.ageBand, equipment: props.equipment };
  const idea = cardIdea(props.pack, safety, props.ideaId, time === 30 ? undefined : time, dismissed) ?? studioIdea({ pack: props.pack, coachId: props.coachId, date: props.date, history: pickFrom, ageBand: props.ageBand, equipment: props.equipment, maxMinutes: time === 30 ? undefined : time });
  const mark = (id: string, state: IdeaState) => {
    setHistory(h => markIdea(h, id, state, props.date)); if (state === 'not_relevant') setDismissed(d => [...d, id]); props.onMark(id, state);
  };
  const record = idea ? history.find(h => h.id === idea.id) : undefined;
  const times = <Chips label="Time you have">{TIMES.map(m => <Chip key={m} label={`≤${m} min`} a11y={`Up to ${m} minutes`} on={time === m} onPress={() => setTime(m)} />)}</Chips>;

  if (!idea) return <Screen title="Try this out" onBack={props.onBack}>
    {!!props.notice && <Alert>{props.notice}</Alert>}
    {times}
    <Card><H3>No ideas match.</H3><P muted>Choose more time or reset your choices to see ideas again.</P></Card>
    {props.onOpenSaved && <Btn label="My saved ideas" kind="quiet" onPress={props.onOpenSaved} />}
    <Btn label="Reset discovery preferences" onPress={() => { setHistory([]); setBase([]); setDismissed([]); setTime(30); props.onReset?.(); }} />
  </Screen>;
  return <Screen title="Try this out" onBack={props.onBack}>
    {!!props.notice && <Alert>{props.notice}</Alert>}
    {times}
    <Tag>{props.pack.label} · {idea.minutes} minutes</Tag>
    <Title>{idea.title}</Title>
    {idea.steps.map(x => <P key={x}>{x}</P>)}
    <Card>
      <H3>Objective</H3><P muted>{idea.objective}</P>
      <H3>Preparation</H3><P muted>{idea.preparation.join(' ') || 'Nothing to prepare'}</P>
    </Card>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ flex: 1 }}><Card><H3>Easier</H3><Small>{idea.easier}</Small></Card></View>
      <View style={{ flex: 1 }}><Card><H3>Harder</H3><Small>{idea.harder}</Small></Card></View>
    </View>
    {props.pack.physical && <P muted>Coach-supervised. Adapt for age and ability.</P>}
    <Btn label={record?.savedOn ? 'Saved to your ideas ✓' : 'Save idea'} onPress={() => mark(idea.id, 'saved')} />
    <Btn label="Add to my next class" kind="secondary" onPress={() => props.onAddToNextClass(idea)} />
    <Chips>{MARKS.map(([label, state]) => <Chip key={state} label={label} on={record?.state === state} onPress={() => mark(idea.id, state)} />)}</Chips>
    <Btn label="Show me fewer ideas like this" kind="quiet" onPress={() => mark(idea.id, 'not_relevant')} />
    {props.onOpenSaved && <Btn label="My saved ideas" kind="quiet" onPress={props.onOpenSaved} />}
  </Screen>;
}
