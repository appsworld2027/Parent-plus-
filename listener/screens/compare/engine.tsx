// One engine: as a line to tick, and as a card with what it heard.
import React from 'react';
import { Pressable, View } from 'react-native';
import { COST, type Result, STAYS } from '../../compare/book';
import { NAME } from '../../compare/engines';
import type { Ability } from '../../core/types';
import { count } from '../../report/words';
import { Button, c, H, P, s, Text } from '../kit';
import type { Player } from '../player';
import { Words } from './words';

/** An engine that cannot be ticked stays readable, with the reason under its name. */
export function Tick({ ability: a, why, left, on, onPress }: { ability: Ability; why: string | null; left?: number; on: boolean; onPress: () => void }) {
  const lines = [why, `${STAYS[a.stays]}. ${COST[a.cost]}${left === undefined ? '' : `. ${left} left today`}`].filter((x): x is string => !!x), off = why !== null;
  return <Pressable role="checkbox" aria-checked={on} aria-disabled={off} disabled={off} aria-label={[NAME[a.id], off ? 'cannot be chosen' : null, ...lines].filter(Boolean).join('. ')} onPress={onPress} style={[s.choice, on && s.chosen, off && { borderStyle: 'dashed' }]}>
    <View style={[s.dot, { borderRadius: 6 }, off && { borderColor: c.border }, on && { borderColor: c.sky }]}>{on && <Text aria-hidden style={{ color: c.sky, fontSize: 14, lineHeight: 18 }}>✓</Text>}</View>
    <View style={s.grow}><Text style={[s.text, s.bold, off && { color: c.muted }]}>{NAME[a.id]}</Text>{lines.map(l => <Text key={l} style={s.small}>{l}</Text>)}</View>
  </Pressable>;
}

const NONE: boolean[] = [];
export function ResultCard({ result: { row, transcript, doubtful, failed }, width, against, isMeasure, player, onPlay, onWinner }: { result: Result; width: number; against: string | null; /** The others are held against this one. */ isMeasure: boolean; player: Player; onPlay: (from: number) => void; onWinner: () => void }) {
  const name = NAME[row.engine], took = row.ms === null ? '' : ` · ${(row.ms / 1000).toFixed(1)} s`;
  return <View role="region" aria-label={`${name}${row.winner ? ', winner' : ''}`} style={[s.card, { width }, row.winner && { borderColor: c.mint, borderWidth: 2 }, !row.ok && s.bad]}>
    <H level={3}>{name}</H><P small>{`${STAYS[row.stays]} · ${COST[row.cost]}${took}`}</P>
    {!row.ok || !transcript ? <P>{row.why ?? 'It gave no words.'}</P> : <>
      <P small>{[row.doubtful === null ? null : count(row.doubtful, 'doubtful word'), row.wrongPercent === null ? null : `${row.wrongPercent} % wrong words`, row.namesSaid === null ? null : `${row.namesRight} of ${row.namesSaid} names right`].filter(Boolean).join(' · ')}</P>
      <Button label={row.winner ? '★ Winner' : 'Pick as winner'} name={row.winner ? `Winner: ${name}. Tap to take it back` : `Pick as winner: ${name}`} onPress={onWinner} />
      {failed && <P small>{`The last try failed: ${failed} These are the words of the run before.`}</P>}
      {isMeasure && <P small>The others are held against this one.</P>}
      <Words transcript={transcript} doubtful={doubtful ?? NONE} against={against} player={player} onPlay={onPlay} /></>}
  </View>;
}
