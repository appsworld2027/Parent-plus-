// The words of one engine in short rows. While the sound plays, only the row with the spoken word is drawn again.
// Every mark is a sign and a word as well as a colour: ≠ before a word that is different, (?) after a doubtful one.
import React, { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { currentWord, shown, type Shown } from '../../compare/marks';
import { clock } from '../../compare/piece';
import type { Transcript } from '../../core/types';
import { c, P, s, TAP, Text, w } from '../kit';
import { type Player, usePlayer } from '../player';

const ROW = 12;
export const Legend = () => <P small>≠ before a word: different. (?) after a word: doubtful. Tap the words to hear them.</P>;
const list = (words: Shown[], is: (x: Shown) => boolean, name: string) => { const all = words.filter(is).map(x => x.text); return all.length ? ` ${name}: ${all.join(', ')}.` : ''; };

const Row = memo(function Row({ words, next, player, onPlay }: { words: Shown[]; /** When the next row begins. */ next: number; player: Player; onPlay: (from: number) => void }) {
  const from = words[0].from, now = usePlayer(player, p => (p.key !== null && p.at >= from && p.at < next ? currentWord(words, p.at) : -1));
  return <Pressable role="button" aria-label={`From ${clock(from)}: ${words.map(x => x.text).join(' ')}.${list(words, x => x.different, 'different')}${list(words, x => x.doubtful, 'doubtful')}`} onPress={() => onPlay(from)} style={{ minHeight: TAP, justifyContent: 'center' }}>
    <Text style={{ fontSize: 17, lineHeight: 27 }}>{words.map((x, i) => <React.Fragment key={i}>{i > 0 && ' '}<Text aria-current={i === now || undefined} style={[(x.different || x.doubtful) && { textDecorationLine: 'underline', textDecorationColor: x.different ? c.rose : c.sun }, x.different && { color: c.rose, fontWeight: w(700) }, i === now && { backgroundColor: c.sky, color: '#04202e', fontWeight: w(700) }]}>{`${x.different ? '≠' : ''}${x.text}${x.doubtful ? '(?)' : ''}`}</Text></React.Fragment>)}</Text>
  </Pressable>;
});

/** `against` null: held against nothing. The differences take long on a phone, so the words stand there first and the marks come after, one card at a time. */
export const Words = memo(function Words({ transcript: t, doubtful, against, player, onPlay }: { transcript: Transcript; doubtful: readonly boolean[]; against: string | null; player: Player; onPlay: (from: number) => void }) {
  const plain = useMemo(() => shown(t, doubtful, null), [t, doubtful]), [marked, setMarked] = useState<{ plain: Shown[]; against: string; words: Shown[] } | null>(null);
  useEffect(() => { if (against === null) return; const later = setTimeout(() => setMarked({ plain, against, words: shown(t, doubtful, against) }), 0); return () => clearTimeout(later); }, [t, doubtful, against, plain]);
  const words = marked && marked.plain === plain && marked.against === against ? marked.words : plain, rows = useMemo(() => Array.from({ length: Math.ceil(words.length / ROW) }, (_, i) => words.slice(i * ROW, (i + 1) * ROW)), [words]);
  return <View style={s.stack}>{!words.length && <P>It heard no words.</P>}{rows.map((r, i) => <Row key={i} words={r} next={rows[i + 1]?.[0].from ?? Infinity} player={player} onPlay={onPlay} />)}
    {t.gaps.map((g, i) => <P key={`gap-${i}`} small>{`Not heard from ${clock(g.from)} to ${clock(g.to)}: ${g.why}`}</P>)}</View>;
});
