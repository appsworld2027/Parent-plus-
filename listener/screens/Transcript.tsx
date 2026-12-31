// The words with their sound: the list follows the sound, a tap on a word plays it. Doubtful words carry a question mark and a line below, not only a colour.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Transcript as Words } from '../core/types.ts';
import { clock, count, ENGINES, span, STAYS } from '../report/words.ts';
import { Button, c, Card, P, s, Say, TAP, Text, useStill, w } from './kit.tsx';
import { type Player, usePlayer } from './player.ts';
import { placeOf, type Row, rowsOf } from './rows.ts';

const VOICE = { coach: 'Coach', unsure: 'Not sure who', other: 'Not the coach' } as const;
/** `now`: the place of the spoken word in this row, or -1. Only the row that is left and the row that is reached are drawn again. */
const Line = memo(function Line({ row, now, onPlay }: { row: Row; now: number; onPlay: (from: number) => void }) {
  if (row.kind === 'gap') return <View style={{ paddingBottom: 14 }}><Card tone="warn"><P>{`Not heard from ${clock(row.from)} to ${clock(row.to)}: ${row.why}`}</P></Card></View>;
  return <View style={{ paddingBottom: 14 }}>{!row.on && <Text style={s.small}>{`${clock(row.from)}${row.voice ? ` · ${VOICE[row.voice]}` : ''}`}</Text>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{row.words.map((x, i) => { const on = i === now;
      return <Pressable key={i} role="button" aria-label={x.doubtful ? `${x.text}, doubtful` : x.text} aria-current={on || undefined} onPress={() => onPlay(x.from)} style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 2, borderColor: on ? c.text : 'transparent', backgroundColor: on ? c.sky : 'transparent' }}>
        <Text style={[{ fontSize: 18, lineHeight: 27 }, x.doubtful && { textDecorationLine: 'underline', textDecorationColor: c.sun }, on && { color: '#04202e', fontWeight: w(700) }]}>{x.doubtful ? `${x.text} ?` : x.text}</Text></Pressable>; })}</View></View>;
});

function Controls({ player, end, follow, onFollow }: { player: Player; end: number; follow: boolean; onFollow: () => void }) {
  const at = usePlayer(player, x => Math.floor(x.at)), plays = usePlayer(player, x => x.playing), failed = usePlayer(player, x => x.failed), go = (to: number) => player.play('transcript', Math.min(Math.max(0, to), Math.max(0, end - 1)));
  return <View style={{ borderTopWidth: 1, borderColor: c.border, backgroundColor: c.surface }}><View style={[s.body, { paddingVertical: 10, gap: 8 }]}>
    {failed && <P>The sound could not be played.</P>}{!follow && <Button label="Follow the sound" onPress={onFollow} />}
    <View style={[s.row, { justifyContent: 'space-between' }]}><Button label="− 10 s" name="Back 10 seconds" onPress={() => go(player.get().at - 10)} />
      <Button label={plays ? '❚❚ Pause' : '▶ Play'} name={plays ? 'Pause' : 'Play'} kind="main" onPress={() => (plays ? player.pause() : go(player.get().at >= end - 1 ? 0 : player.get().at))} />
      <Button label="+ 10 s" name="On 10 seconds" onPress={() => go(player.get().at + 10)} /><Text style={{ fontVariant: ['tabular-nums'] }} aria-label={`At ${clock(at)} of ${clock(end)}`}>{`${clock(at)} / ${clock(end)}`}</Text></View></View></View>;
}

export function Transcript({ words: t, end, unheard, older, onSummary, player, onAgain, again }: { words: Words | null; end: number; /** Seconds recorded that no engine finished hearing. */ unheard: number; /** A summary was made before words were added. */ older: boolean; onSummary: () => void; player: Player; /** The same engine on the whole recording. */ onAgain: () => void; again: 'idle' | 'working' | 'failed' | /** Done: so many words are new. */ number | /** It heard nothing, for this reason. */ { why: string } }) {
  const edge = useSafeAreaInsets(), still = useStill(), rows = useMemo(() => (t ? rowsOf(t) : []), [t]), place = usePlayer(player, x => { const p = x.key === null ? { row: -1, word: -1 } : placeOf(rows, x.at); return `${p.row} ${p.word}`; }), [row, word] = place.split(' ').map(Number);
  const list = useRef<FlatList<Row>>(null), [follow, setFollow] = useState(true), later = useRef<ReturnType<typeof setTimeout> | null>(null), plays = usePlayer(player, x => x.playing);
  const show = useCallback((index: number, animated: boolean) => list.current?.scrollToIndex({ index, viewPosition: 0.3, animated }), []);
  useEffect(() => { if (follow && plays && row >= 0) show(row, !still); }, [row, follow, plays, still, show]);
  useEffect(() => () => { if (later.current) clearTimeout(later.current); }, []);
  const play = useCallback((from: number) => { setFollow(true); player.play('transcript', from); }, [player]);
  const all = useMemo(() => t?.utterances.flatMap(u => u.words) ?? [], [t]), doubtful = useMemo(() => all.filter(x => x.doubtful).length, [all]), to = all.at(-1)?.to ?? 0;
  const hear = <>{again === 'working' ? <Card><P>The engine hears the recording again. This can take many minutes. Keep the app open.</P></Card> : <Button label="Write the words from the recording" onPress={onAgain} />}{again === 'failed' && <Card tone="bad"><P>The engine could not do it. The recording is safe.</P></Card>}{typeof again === 'object' && <Card tone="bad"><P>{`${again.why.replace(/[^.]$/, '$&.')} The recording is safe.`}</P></Card>}</>;
  const head = <View style={[s.stack, { paddingBottom: 14 }]}>{t && <P small>{`${ENGINES[t.engine]}${t.runsAs && t.runsAs !== t.engine ? ` (${t.runsAs})` : ''}. ${STAYS[t.stays]}. ${count(all.length, 'word')}, ${doubtful} doubtful.`}</P>}
    {all.length ? <P small>Tap a word to hear it. A question mark means the engine was not sure.</P> : <><Card><P>No words were heard in this class.</P></Card>{end > 0 && hear}</>}
    <Say>{typeof again !== 'number' ? null : again ? `${count(again, 'word')} ${again === 1 ? 'was' : 'were'} added. The words you had stay as they were.` : 'Nothing new was heard. The words you had stay as they were.'}</Say>
    {older && <><P>The summary was made before the new words. You can write it again there.</P><Button label="Open the summary" onPress={onSummary} /></>}
    {all.length > 0 && (end - to > 60 || unheard > 1) && <>{unheard > 1 && <Card tone="warn"><P>{`${span(unheard)} of the recording was not heard by the engine. It can hear the recording again and add only what is missing.`}</P></Card>}{end - to > 60 && <Card tone="warn"><P>{`The last words are at ${clock(to)}, the recording ends at ${clock(end)}. If somebody spoke after that, the engine did not hear it.`}</P></Card>}{hear}</>}</View>;
  return <View style={{ flex: 1 }}>
    <FlatList ref={list} style={{ flex: 1 }} data={rows} extraData={place} keyExtractor={r => r.key} renderItem={({ item, index }) => <Line row={item} now={index === row ? word : -1} onPlay={play} />} ListHeaderComponent={head} contentContainerStyle={[s.body, { gap: 0, paddingTop: 4 }]}
      initialNumToRender={10} maxToRenderPerBatch={8} windowSize={7} onScrollBeginDrag={() => setFollow(false)}
      onScrollToIndexFailed={x => { list.current?.scrollToOffset({ offset: x.averageItemLength * x.index, animated: false }); if (later.current) clearTimeout(later.current); later.current = setTimeout(() => show(x.index, false), 120); }} />
    {end > 0 && <View style={{ paddingBottom: edge.bottom, backgroundColor: c.surface }}><Controls player={player} end={end} follow={follow} onFollow={() => { setFollow(true); if (row >= 0) show(row, !still); }} /></View>}
  </View>;
}
