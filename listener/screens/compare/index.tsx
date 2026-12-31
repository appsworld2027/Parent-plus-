// The founder's comparison: one piece of the class through every engine, side by side with its sound (ORDER section 4).
// The engines on the phone run after one button. Sound leaves only through SendPiece, the one button that says so.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { type Book, change, keep, open, pageOf, winner } from '../../compare/book';
import { type Engines, enginesOf, NAME, whyNot } from '../../compare/engines';
import { textOf, warm } from '../../compare/marks';
import { clock, MOST, pieceOf, same, secondsIn, secondsOf, type Span } from '../../compare/piece';
import { type Outcome, runCloud, runPhone } from '../../compare/run';
import type { Ability, EngineId, RecorderStatus, Tap } from '../../core/types';
import { isCloudEar, SERVICE_OF } from '../../gate/ears';
import { SendPiece } from '../../gate/SendPiece';
import { Button, Card, Choice, Choices, Field, Fold, H, P, s, Say } from '../kit';
import type { CompareProps } from '../OneClass';
import { type Player, playerOf, usePlayer } from '../player';
import { ResultCard, Tick } from './engine';
import { Table } from './table';
import { Legend } from './words';

const LENGTHS: [number, string][] = [[30, '30 seconds'], [60, '1 minute'], [120, '2 minutes'], [MOST, '3 minutes']];
const records = (x: RecorderStatus) => x.state === 'recording' || x.state === 'silenced', spanText = (x: Span) => `${clock(x.from)} to ${clock(x.to)}`;

export function Compare({ recorder, hearing, gate, info }: CompareProps) {
  const [engines, setEngines] = useState<Engines | null>(null), [total, setTotal] = useState(0), [book, setBook] = useState<Book | null>(null), [lost, setLost] = useState(false), [recording, setRecording] = useState(false), here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const look = useCallback(async () => {
    setLost(false);
    try { const [e, pieces, b, now] = await Promise.all([enginesOf(hearing, gate), recorder.pieces(info.id), open(recorder, info.id), recorder.status()]); if (!here.current) return; setEngines(e); setTotal(secondsIn(pieces)); setBook(b); setRecording(records(now)); } catch { if (here.current) setLost(true); }
  }, [recorder, hearing, gate, info.id]);
  useEffect(() => { void look(); }, [look]); useEffect(() => recorder.onStatus(x => setRecording(records(x))), [recorder]);
  if (lost) return <><Say tone="bad">This class could not be read for comparing.</Say><Button label="Try again" onPress={() => void look()} /></>;
  if (!engines || !book) return <P>Looking which engines can be compared…</P>;
  if (engines.signIn) return <Card tone="warn"><P>Comparing engines is only for the Admin. Sign in above to open it.</P></Card>;
  if (recording) return <Card tone="warn"><P>A class is being recorded. Comparing waits until the recording is over.</P></Card>;
  if (!total) return <Card><P>There is no sound in this class, so there is nothing to compare.</P></Card>;
  return <Bench {...{ recorder, hearing, gate, info, engines: engines.list, total, book }} onEngines={list => setEngines({ ...engines, list })} onBook={setBook} onLook={look} />;
}

type BenchProps = Omit<CompareProps, 'summarise'> & { engines: Ability[]; total: number; book: Book; onEngines(list: Ability[]): void; onBook(b: Book): void; onLook(): Promise<void> };
function Bench({ recorder, hearing, gate, info, engines, total, book, onEngines, onBook, onLook }: BenchProps) {
  const [start, setStart] = useState('0:00'), [long, setLong] = useState(60), [picked, setPicked] = useState<Span | null>(null), [without, setWithout] = useState<ReadonlySet<EngineId>>(new Set());
  const [phone, setPhone] = useState<{ stop: AbortController; engine: EngineId | null } | null>(null), [sending, setSending] = useState<readonly EngineId[] | null>(null), [note, setNote] = useState<{ text: string; bad: boolean } | null>(null), [looking, setLooking] = useState(false), [fileLeft, setFileLeft] = useState(false);
  const here = useRef(true), running = useRef<AbortController | null>(null), busy = useRef(false), { width } = useWindowDimensions(), player = useMemo(() => playerOf(recorder, info.id), [recorder, info.id]);
  useEffect(() => { here.current = true; return () => { here.current = false; running.current?.abort(); }; }, []); useEffect(() => () => player.close(), [player]);

  const from = secondsOf(start), span = picked ?? (from === null ? null : pieceOf(from, long, total)), page = span && pageOf(book, span), left = gate.left();
  const move = (f: () => void) => { if (player.get().playing) player.pause(); setPicked(null); f(); };
  const whys = new Map(engines.map(a => [a.id, whyNot(a, span, left)])), chosen = engines.filter(a => whys.get(a.id) === null && !without.has(a.id)).map(a => a.id), own = chosen.filter(e => !isCloudEar(e)), cloud = chosen.filter(isCloudEar);
  const tick = (e: EngineId) => setWithout(old => { const next = new Set(old); if (!next.delete(e)) next.add(e); return next; });

  /** Every change goes through the one queue of this class, also when this screen is closed meanwhile. */
  const store = async (f: (b: Book) => Book | Promise<Book>) => {
    try { const r = await change(recorder, info.id, f); if (!here.current) return; onBook(r.book); setNote(old => (r.kept ? (old?.bad ? null : old) : { bad: true, text: 'The phone could not write this down, so it is not kept after you close the app. Make room on the phone and run it again.' })); }
    catch { if (here.current) setNote({ bad: true, text: 'The earlier results could not be read just now, so this one was not kept. Try again.' }); }
  };
  /** `at`: the piece of the run, not the one that is on the screen by now. */
  const put = (at: Span, o: Outcome) => { if (here.current) setNote({ bad: false, text: `${NAME[o.engine]}: ${o.ok ? 'done' : o.why}` }); return store(async b => {
    const old = pageOf(b, at), others = (old?.results ?? []).flatMap(r => (r.row.engine !== o.engine && r.transcript ? [r.transcript] : [])); if (o.ok) await warm([...others, o.transcript], info.children);
    return keep(b, info, at, [o], old?.truth ?? '', engines); }); };
  async function onPhone() {
    if (!span || !own.length || running.current) return; const stop = new AbortController(), kept: Promise<void>[] = []; running.current = stop; if (player.get().playing) player.pause(); setNote(null); setPhone({ stop, engine: null });
    try { await runPhone({ hearing, classId: info.id, ...span, engines: own, names: info.children, language: info.language, signal: stop.signal, started: engine => { if (here.current) setPhone({ stop, engine }); }, on: o => { if (!stop.signal.aborted) kept.push(put(span, o)); } }); await Promise.all(kept); }
    finally { running.current = null; if (here.current) setPhone(null); }
  }
  async function onTap(tap: Tap) {
    if (busy.current) return; busy.current = true; const kept: Promise<void>[] = []; setNote(null); setSending(tap.engines);
    try { await runCloud({ gate, tap, language: info.language, on: o => { kept.push(put({ from: tap.from, to: tap.to }, o)); if (here.current) setSending(old => old && old.filter(e => e !== o.engine)); } }); await Promise.all(kept); }
    finally { busy.current = false; if (here.current) setSending(null); }
  }
  const play = useCallback((at: number) => { if (span) player.play('piece', at, span.to); }, [player, span?.from, span?.to]); // eslint-disable-line react-hooks/exhaustive-deps

  const working = [phone?.engine ? `${NAME[phone.engine]} is listening…` : phone ? 'Starting…' : null, sending?.length ? `Waiting for: ${sending.map(e => NAME[e]).join(', ')}` : null].filter(Boolean).join(' ');
  return <View style={{ gap: 14 }}>
    <H>The piece</H><Field label="Start" hint="Minutes and seconds, for example 12:34" value={picked ? clock(picked.from) : start} onChange={v => move(() => setStart(v))} />
    <Choices label="Length">{LENGTHS.map(([n, name]) => <Choice key={n} name={name} on={!picked && long === n} onPress={() => move(() => { if (picked) setStart(clock(picked.from)); setLong(n); })} />)}</Choices>
    {span ? <P>{`From ${spanText(span)}. The class has ${clock(total)}.`}</P> : <Say tone="bad">Write the start as minutes and seconds, for example 12:34.</Say>}
    {span && <PlayPiece player={player} onPlay={() => play(span.from)} />}
    {book.pieces.length > 0 && <><H level={3}>Compared before</H><View style={s.row}>{book.pieces.map(p => <Button key={`${p.from}-${p.to}`} label={spanText(p)} name={`${spanText(p)}, compared before${span && same(p, span) ? ', open now' : ''}`} onPress={() => move(() => setPicked({ from: p.from, to: p.to }))} />)}</View></>}

    <H>The engines</H>
    {engines.map(a => <View key={a.id} style={s.stack}><Tick ability={a} why={whys.get(a.id) ?? null} left={isCloudEar(a.id) ? left?.[SERVICE_OF[a.id]] : undefined} on={chosen.includes(a.id)} onPress={() => tick(a.id)} />
      {!a.ready && a.needs === 'download' && <Download ability={a} hearing={hearing} onReady={ready => onEngines(engines.map(x => (x.id === a.id ? ready : x)))} />}</View>)}
    <Button label={looking ? 'Looking…' : 'Look again which engines can run'} off={looking || !!phone || !!sending} onPress={() => { setLooking(true); void onLook().finally(() => { if (here.current) setLooking(false); }); }} />

    <Button label="Compare on the phone" kind="main" off={!span || !own.length || !!phone} onPress={() => void onPhone()} />
    <P small>{own.length ? `${own.map(e => NAME[e]).join(', ')}. One after the other. No sound leaves the phone.` : 'No engine of the phone is chosen.'}</P>
    {phone && <Button label="Stop" kind="danger" off={phone.stop.signal.aborted} onPress={() => { phone.stop.abort(); setPhone({ ...phone }); }} />}
    <SendPiece recorder={recorder} classId={info.id} from={span?.from ?? 0} to={span?.to ?? 0} engines={span ? cloud : []} goesTo={span ? cloud.map(e => NAME[e]) : []} busy={!!sending} onTap={t => void onTap(t)} onLeft={() => { if (here.current) setFileLeft(true); }} />
    <Say tone="bad">{fileLeft ? 'The sound file of this piece could not be removed from the phone. It goes when you delete this class.' : null}</Say>
    <Say>{working || null}</Say><Say tone={note?.bad ? 'bad' : undefined}>{note?.text}</Say>

    <H>Side by side</H>
    {!span || !page?.results.length ? <P>Nothing was compared for this piece yet.</P> : <SideBySide key={spanText(span)} {...{ page, player, info }} width={Math.min(320, Math.max(220, Math.round(width * 0.62)))} onPlay={play} onWinner={e => void store(b => winner(b, span, e))} onTruth={t => store(b => keep(b, info, span, [], t, engines))} />}
    <Fold label="All results">{() => <Table recorder={recorder} book={book} />}</Fold>
  </View>;
}

function PlayPiece({ player, onPlay }: { player: Player; onPlay: () => void }) {
  const plays = usePlayer(player, x => x.playing), failed = usePlayer(player, x => x.failed);
  return <><Button label={plays ? '❚❚ Pause' : '▶ Play this piece'} name={plays ? 'Pause' : 'Play this piece'} onPress={() => (plays ? player.pause() : onPlay())} /><Say tone="bad">{failed ? 'The sound could not be played.' : null}</Say></>;
}

function Download({ ability: a, hearing, onReady }: Pick<CompareProps, 'hearing'> & { ability: Ability; onReady(a: Ability): void }) {
  const [part, setPart] = useState<number | null | 'idle' | 'failed'>('idle'), here = useRef(true), works = part === null || typeof part === 'number'; useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const get = () => { setPart(null); hearing.download(a.id, p => { if (here.current) setPart(p); }).then(x => { if (here.current) { setPart('idle'); onReady(x); } }, () => { if (here.current) setPart('failed'); }); };
  return <><Button label={works ? `Downloading…${part === null ? '' : ` ${Math.round(part * 100)} %`}` : 'Download'} name={works ? undefined : `Download ${NAME[a.id]}`} off={works} onPress={get} /><P small>Only the model comes to the phone. No sound and no words leave it.</P><Say tone="bad">{part === 'failed' ? 'The download did not finish. Try again.' : null}</Say></>;
}

type Measure = 'truth' | EngineId;
function SideBySide({ page, player, info, width, onPlay, onWinner, onTruth }: Pick<CompareProps, 'info'> & { page: Book['pieces'][number]; player: Player; width: number; onPlay: (from: number) => void; onWinner: (e: EngineId) => void; onTruth: (t: string) => Promise<void> }) {
  const [typed, setTyped] = useState(page.truth), [wish, setWish] = useState<Measure | null>(null), done = page.results.filter(r => r.row.ok && r.transcript), truth = page.truth.trim();
  const can: Measure[] = [...(truth ? ['truth' as const] : []), ...(done.length > 1 ? done.map(r => r.row.engine) : [])], measure = wish && can.includes(wish) ? wish : can[0] ?? null, other = done.find(r => r.row.engine === measure)?.transcript, against = useMemo(() => (measure === 'truth' ? truth : other ? textOf(other) : null), [measure, truth, other]);
  return <View style={{ gap: 14 }}>
    <Legend />
    <ScrollView horizontal contentContainerStyle={{ gap: 10, alignItems: 'flex-start' }}>{page.results.map(r => <ResultCard key={r.row.engine} result={r} width={width} against={r.row.engine === measure ? null : against} isMeasure={r.row.engine === measure && done.length > 1} player={player} onPlay={onPlay} onWinner={() => onWinner(r.row.engine)} />)}</ScrollView>
    {can.length > 1 && <Choices label="Show what is different from">{can.map(m => <Choice key={m} name={m === 'truth' ? 'What was really said' : NAME[m]} on={m === measure} onPress={() => setWish(m)} />)}</Choices>}
    <Field label="What was really said" hint={info.children.length ? 'Type it with the names. It stays on the phone.' : 'It stays on the phone.'} value={typed} onChange={setTyped} tall />
    <Button label="Work out the numbers" off={typed === page.truth} onPress={() => void onTruth(typed)} />
  </View>;
}
