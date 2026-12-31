// The summary, (a) to (f) of ORDER.md: each line with its exact words, the moment to hear, and the founder's rating.
import React, { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import type { Ability, AiId, ClassInfo, Line, Part, Rating, Summary as Made, Transcript, Utterance } from '../core/types.ts';
import { AIS, clock, count, IMPORTANT, isCloud, PARTS, size } from '../report/words.ts';
import { AI_OFF, DRAFTS_OFF } from '../summary/switch';
import { AiChoice, aisOf, type Cloud } from './cloud.tsx';
import { Button, Card, Choice, Choices, Field, Fold, H, P, s, Say, Text } from './kit.tsx';
import { type Player, usePlayer } from './player.ts';

export const DRAFT = 'Draft: nothing is saved to a child or sent to a parent.';
/** Why a moment stands behind the limit (summary/index.ts; CONTRACT.md, decision 23c). */
const MORE = 'more to look at';
type Verdict = Exclude<Rating['verdict'], 'missing'>;
const VERDICTS: [Verdict, string][] = [['right', 'Right'], ['wrong', 'Wrong'], ['wrong-child', 'Wrong child']];

const Said = memo(function Said({ line, whole, from, to, player, verdict, onRate }: { line: Line; /** Everything that was said there; null: those words are not on the phone any more. */ whole: string | null; /** What a tap plays. */ from: number; to: number; player: Player; verdict: Verdict | null; onRate: (line: string, v: Verdict | null) => void }) {
  const plays = usePlayer(player, x => x.playing && x.key === line.id), failed = usePlayer(player, x => x.failed && x.key === line.id), at = clock(from);
  return <Card>
    {line.important && <H level={3}>{`${IMPORTANT[line.important]}${line.child ? `: ${line.child}` : ''}`}</H>}
    <P>{line.text}</P><Text style={s.small}>{`Exact words: “${line.quote}”`}</Text><Text style={s.small}>{whole === null ? 'The words of this moment are not on the phone any more.' : `All that was said there: “${whole}”`}</Text>
    <View style={s.row}><Button label={plays ? '❚❚ Pause' : `▶ Hear ${at}`} name={plays ? 'Pause' : `Hear the moment at ${at}: ${whole === null ? line.quote : line.text}`} onPress={() => (plays ? player.pause() : player.play(line.id, from, to))} /><P small>{line.by === 'ai' ? 'Written by the AI' : 'Written by the rules'}</P></View>
    {failed && <Say tone="bad">This moment could not be played.</Say>}
    <View role="radiogroup" aria-label={`My rating: ${line.text}`} style={s.row}>{VERDICTS.filter(([v]) => v !== 'wrong-child' || line.child !== null).map(([v, name]) => <Rate key={v} name={name} on={verdict === v} onPress={() => onRate(line.id, verdict === v ? null : v)} />)}</View>
  </Card>;
});
/** The chosen one has a tick and a thick edge as well as another colour. */
const Rate = ({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) => <View style={{ flexGrow: 1 }}><Choice name={name} on={on} onPress={onPress} /></View>;

/** What stands under no line, with its moment to hear. A line of the AI that did not hold has no moment of its own. */
const Aside = ({ id, what: { text, why, from, to }, why: tell, player }: { id: string; what: Made['dropped'][number]; /** Say why it is here. */ why?: boolean; player: Player }) => <Card><P>{text || '(empty line)'}</P>{tell && <P small>{why}</P>}
  {from !== undefined && to !== undefined && <Button label={`▶ Hear ${clock(from)}`} name={`Hear the moment at ${clock(from)}: ${text}`} onPress={() => player.play(id, from, to)} />}</Card>;

/** The whole utterances of a line (CONTRACT.md, decision 8). A draft for a parent has several, at other times than `from`. null: the words were written again after this summary. */
/** An important moment shows all its quotes, so a tap plays all of them, first word to last; any other line plays its own words. */
function spanOf(l: Line, all: Map<string, Utterance>): { from: number; to: number } { const its = l.utterances.flatMap(id => all.get(id) ?? []); return l.part === 'important' && l.text.includes(' … ') && its.length === l.utterances.length ? { from: Math.min(l.from, ...its.map(u => u.from)), to: Math.max(l.to, ...its.map(u => u.to)) } : { from: l.from, to: l.to }; }
function wholeOf(l: Line, all: Map<string, Utterance>): string | null { const its = l.utterances.flatMap(id => all.get(id) ?? []); return its.length && its.length === l.utterances.length ? its.map(u => u.words.map(x => x.text).join(' ')).join(' … ') : null; }
const byChild = (lines: Line[], order: string[]) => { const names = [...new Set([...order, ...lines.map(l => l.child ?? '')])]; return names.map(n => [n, lines.filter(l => (l.child ?? '') === n)] as const).filter(([, l]) => l.length); };
/** What happened to one request (listener/summary): 0 out means that it never left, 0 back that no answer came. */
const wayOf = (x: Made['sent'][number]) => (!x.bytesOut ? 'Prepared, not sent.' : !x.bytesIn ? `May have been sent: ${size(x.bytesOut)}. No answer came back.` : `Sent ${size(x.bytesOut)}, came back ${size(x.bytesIn)}, took ${(x.ms / 1000).toFixed(1)} s.`);
function Sent({ made }: { made: Made }) {
  if (!made.sent.length) return <P>{isCloud(made.ai) ? 'Nothing was sent to an AI.' : 'Nothing was sent. This was written on the phone.'}</P>;
  return <>{made.sent.map((x, i) => <Card key={i} label={`Request ${i + 1}`}><H level={3}>{`Request ${i + 1} of ${made.sent.length}: ${AIS[x.ai]}`}</H><P small>{`${wayOf(x)} The names were hidden before.`}</P><Text selectable style={[s.text, { fontSize: 14, lineHeight: 21 }]}>{x.body}</Text></Card>)}</>;
}
function Missing({ made: { engine, ai }, ratings, onRatings }: { made: Made; ratings: Rating[]; onRatings: (r: Rating[]) => void }) {
  const [part, setPart] = useState<Part>('child'), [text, setText] = useState(''), mine = ratings.flatMap(r => (r.verdict === 'missing' && r.engine === engine && r.ai === ai ? [r] : []));
  return <View style={s.stack}><H>What is missing</H>
    {mine.map((r, i) => <Card key={i}><P>{`${PARTS[r.part]}: ${r.text}`}</P><Button label="Remove" name={`Remove: ${r.text}`} onPress={() => onRatings(ratings.filter(x => x !== r))} /></Card>)}
    <Fold label="Add something that is missing">{() => <><Choices label="Where it belongs">{(Object.keys(PARTS) as Part[]).map(p => <Choice key={p} name={PARTS[p]} on={part === p} onPress={() => setPart(p)} />)}</Choices>
      <Field label="What is missing" hint="It stays on this phone" value={text} onChange={setText} tall /><Button label="Add" name="Add what is missing" off={!text.trim()} onPress={() => { onRatings([...ratings, { engine, ai, line: null, verdict: 'missing', part, text: text.trim() }]); setText(''); }} /></>}</Fold></View>;
}

export function Summary({ info, words, summaries, older, shown, onShow, writing, failed, canWrite, ratings, onRatings, onWrite, player, cloud, phoneAi }: {
  info: ClassInfo; words: Transcript | null; summaries: Made[]; /** Made before words were added. */ older: AiId[]; shown: AiId; onShow: (ai: AiId) => void; writing: AiId | null; failed: AiId | null; canWrite: boolean; ratings: Rating[]; onRatings: (r: Rating[]) => void; onWrite: (ai: AiId) => void; player: Player; cloud: Cloud; phoneAi?: Ability<AiId>;
}) {
  const made = summaries.find(x => x.ai === shown) ?? null, ais = aisOf(cloud, phoneAi), [next, setNext] = useState<AiId>('rules'), pick = ais.find(a => a.id === next)?.ready ? next : 'rules';
  const engine = made?.engine ?? info.engine, verdict = (id: string) => { const r = ratings.find(x => x.line === id && x.engine === engine && x.ai === shown); return r && r.verdict !== 'missing' ? r.verdict : null; };
  const rate = React.useCallback((id: string, v: Verdict | null) => onRatings([...ratings.filter(x => !(x.line === id && x.engine === engine && x.ai === shown)), ...(v ? [{ engine, ai: shown, line: id, verdict: v }] : [])]), [ratings, onRatings, engine, shown]);
  const said = useMemo(() => new Map(words?.utterances.map(u => [u.id, u])), [words]);
  const lines = (part: Part) => made!.lines.filter(l => l.part === part), draw = (list: readonly Line[]) => list.map(l => <Said key={l.id} line={l} whole={wholeOf(l, said)} {...spanOf(l, said)} player={player} verdict={verdict(l.id)} onRate={rate} />), none = <P small>Nothing.</P>;
  const more = made?.dropped.filter(d => d.why === MORE) ?? [], removed = made?.dropped.filter(d => d.why !== MORE) ?? [];
  return <>
    <Card tone="warn"><P>{DRAFT}</P></Card>
    <Say>{writing ? `${AIS[writing]} is writing the summary…` : null}</Say>
    <Say tone="bad">{failed ? `${AIS[failed]} could not write the summary. Your recording and its words are safe.` : null}</Say>
    {failed && !writing && <Button label="Try again" onPress={() => onWrite(failed)} />}
    {summaries.length > 1 && <Choices label="Which summary">{summaries.map(x => <Choice key={x.ai} name={AIS[x.ai]} on={shown === x.ai} onPress={() => onShow(x.ai)} />)}</Choices>}
    {made && older.includes(shown) && !writing && <Card tone="warn"><P>Words were added after this summary was made, so it does not know them. Written again, its lines and your ratings of them are replaced.</P><Button label="Write it again" name="Write it again" off={!ais.find(a => a.id === shown)?.ready} onPress={() => onWrite(shown)} />{!ais.find(a => a.id === shown)?.ready && <P small>{`${AIS[shown]} cannot write now. Below, under “Write it with another AI”, you can ${AI_OFF === null ? 'sign in or choose another' : 'choose the fixed rules'}.`}</P>}</Card>}
    {made && <View testID="summary" style={{ gap: 14 }}>
      <P small>{made.ai !== 'rules' && !made.lines.some(l => l.by === 'ai') ? `Asked: ${AIS[made.ai]}. Written by: ${AIS.rules}` : `Written by: ${AIS[made.ai]}`}</P>{made.note && <Card tone="warn"><P>{made.note}</P></Card>}
      <H>Class summary</H>{(['done', 'worked', 'hard'] as const).map(p => <View key={p} style={s.stack}><H level={3}>{PARTS[p]}</H>{lines(p).length ? draw(lines(p)) : none}</View>)}
      <H>{PARTS.child}</H>{lines('child').length ? byChild(lines('child'), info.children).map(([n, l]) => <View key={n} style={s.stack}><H level={3}>{n || 'No name'}</H>{draw(l)}</View>) : none}
      <H>{PARTS.important}</H>{lines('important').length ? draw(lines('important')) : none}
      {more.length > 0 && <Fold label={`More to look at: ${more.length}`}>{() => more.map((d, i) => <Aside key={i} id={`more-${i}`} what={d} player={player} />)}</Fold>}
      <H>{PARTS.next}</H>{lines('next').length ? draw(lines('next')) : none}
      {lines('parent').length ? <><H>{PARTS.parent}</H>{byChild(lines('parent'), info.children).map(([n, l]) => <View key={n} style={s.stack}><H level={3}>{`Draft for ${n || 'no name'}`}</H>{draw(l)}</View>)}</> : DRAFTS_OFF !== null ? <P small>{DRAFTS_OFF}</P> : <><H>{PARTS.parent}</H><P small>Nothing. A child gets a draft only when enough was said.</P></>}
      <H>Nothing heard about</H><P>{made.nothingHeard.length ? made.nothingHeard.join(', ') : 'Every child was heard about.'}</P>
      <Missing key={made.ai} made={made} ratings={ratings} onRatings={onRatings} />
      <Fold label="See what was sent">{() => <Sent made={made} />}</Fold>
      {removed.length > 0 && <Fold label={`See what our checks removed: ${count(removed.length, 'line')}`}>{() => removed.map((d, i) => <Aside key={i} id={`removed-${i}`} what={d} why player={player} />)}</Fold>}
    </View>}
    {canWrite && !writing && <Fold label={made ? 'Write it with another AI' : 'Write the summary'}>{() => <><AiChoice label="Who writes it" ais={ais} value={pick} onChange={setNext} cloud={cloud} />
      {summaries.some(x => x.ai === pick) && <P small>This AI has written already. Its lines and your ratings of them are replaced.</P>}<Button label="Write" name={`Write with ${AIS[pick]}`} kind="main" onPress={() => onWrite(pick)} /></>}</Fold>}
  </>;
}
