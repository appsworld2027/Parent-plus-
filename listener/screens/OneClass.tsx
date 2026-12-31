// One class that is over: Summary, Transcript, Compare and Report. The summary writes itself; nothing is asked of the coach.
import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Pressable, View } from 'react-native';
import type { Ability, AiId, ClassInfo, Rating } from '../core/types.ts';
import { clock, day } from '../report/words.ts';
import { type Cloud, SignIn } from './cloud.tsx';
import type { Desk, Kept, Parts } from './desk.ts';
import { Button, c, Card, P, Page, s, Say, Sure, TAP, Text, w } from './kit.tsx';
import { playerOf } from './player.ts';
import { type Give, Report } from './Report.tsx';
import { Summary } from './Summary.tsx';
import { Transcript } from './Transcript.tsx';

export type CompareProps = Parts & { info: ClassInfo };
const TABS = ['Summary', 'Transcript', 'Compare', 'Report'] as const;
type Tab = (typeof TABS)[number];
function Tabs({ at, onTab }: { at: Tab; onTab: (t: Tab) => void }) {
  return <View role="tablist" aria-label="Parts of this class" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{TABS.map(t => <Pressable key={t} role="tab" aria-selected={at === t} aria-label={t} onPress={() => onTab(t)} style={{ minHeight: TAP, minWidth: TAP, flexGrow: 1, paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: at === t ? c.sky : 'transparent' }}><Text style={{ fontSize: 15, fontWeight: w(at === t ? 800 : 500), color: at === t ? c.text : c.muted }}>{t}</Text></Pressable>)}</View>;
}
export function OneClass({ id, parts, desk, cloud, phoneAi, Compare, give, onBack }: { id: string; parts: Parts; desk: Desk; cloud: Cloud; phoneAi?: Ability<AiId>; Compare?: ComponentType<CompareProps> | null; give?: Give; onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('Summary'), [kept, setKept] = useState<Kept | null>(null), [lost, setLost] = useState(false), [writing, setWriting] = useState<AiId | null>(null), [failed, setFailed] = useState<AiId | null>(null), [shown, setShown] = useState<AiId>('rules'), [again, setAgain] = useState<'idle' | 'working' | 'failed' | number | { why: string }>('idle'), [unkept, setUnkept] = useState(false);
  const player = useMemo(() => playerOf(parts.recorder, id), [parts.recorder, id]), here = useRef(true), hearing = useRef(false); useEffect(() => { here.current = true; return () => { here.current = false; if (hearing.current) void parts.hearing.cancel().catch(() => undefined); }; }, [parts.hearing]); useEffect(() => () => player.close(), [player]);
  const write = useCallback(async (k: Kept, ai: AiId) => {
    if (!k.info || !k.transcript) return; setWriting(ai); setFailed(null);
    try { const made = await desk.summary(k.info, k.transcript, ai), { ratings, older } = await desk.open(id); if (!here.current) return; setKept(old => old && { ...old, ratings, older, summaries: [...old.summaries.filter(x => x.ai !== ai), made] }); setShown(ai); } catch { if (here.current) setFailed(ai); } finally { if (here.current) setWriting(null); }
  }, [desk, id]);
  const load = useCallback(() => { setLost(false); desk.open(id).then(k => { if (!here.current) return; setKept(k); const mine = k.summaries.find(x => x.ai === k.info?.ai) ?? k.summaries[0]; if (mine) setShown(mine.ai); else if (k.info && k.transcript?.utterances.some(u => u.words.length)) void write(k, k.info.ai); }, () => { if (here.current) setLost(true); }); }, [desk, id, write]);
  useEffect(load, [load]);
  const rate = useCallback((ratings: Rating[]) => { setKept(k => k && { ...k, ratings }); setUnkept(false); desk.rate(id, ratings).catch(() => { if (here.current) setUnkept(true); }); }, [desk, id]);
  async function hearAgain() {
    if (!kept?.info || hearing.current) return; hearing.current = true; setAgain('working');
    try { const { added, why } = await desk.hearAgain(kept.info, kept.end, () => here.current); if (!here.current) return; if (why !== null) return setAgain({ why }); const next = await desk.open(id); if (!here.current) return; setKept(next); setAgain(added); if (!next.summaries.length && next.transcript?.utterances.some(u => u.words.length)) void write(next, kept.info.ai); } catch { if (here.current) setAgain('failed'); } finally { hearing.current = false; }
  }
  const go = (t: Tab) => { if (player.get().playing) player.pause(); setTab(t); }, info = kept?.info ?? null, words = kept?.transcript?.utterances.some(u => u.words.length) ?? false;
  const inside = lost ? <><Say tone="bad">This class could not be read.</Say><Button label="Try again" onPress={load} /></> : !kept ? <P>Opening…</P>
    : tab === 'Report' ? <Report id={id} desk={desk} give={give} /> : !info ? <Card tone="warn"><P>The details of this class are not on the phone any more, so it has no summary. Its report still works, and you can delete it.</P></Card>
      : tab === 'Compare' ? !Compare ? <Card><P>Comparing engines is not in this version of the app yet.</P></Card> : <><SignIn cloud={cloud} why="Sign in to compare" about="Comparing is for the founders only." />{cloud.state === 'in' && <Compare {...parts} info={info} />}</>
        : <>{unkept && <Say tone="bad">Your last rating could not be saved. Tap it again.</Say>}{!words && <><Card tone="warn"><P>No words were heard in this class, so there is no summary.</P></Card><Button label="Open the transcript" onPress={() => go('Transcript')} /></>}
          <Summary info={info} words={kept.transcript} summaries={kept.summaries} older={kept.older} shown={shown} onShow={x => { player.pause(); setShown(x); }} writing={writing} failed={failed} canWrite={words} ratings={kept.ratings} onRatings={rate} onWrite={ai => void write(kept, ai)} player={player} cloud={cloud} phoneAi={phoneAi} /></>;
  const top = <><P small>{`${info ? day(info.startedAt) : 'Date not known'}${kept ? ` · ${clock(kept.end)}` : ''}`}</P><Tabs at={tab} onTab={go} /></>;
  if (tab === 'Transcript' && kept && info && !lost) return <Page title={info.name} back={onBack} top={top} scroll={false}><Transcript words={kept.transcript} end={kept.end} unheard={kept.unheard} older={kept.older.length > 0} onSummary={() => go('Summary')} player={player} onAgain={() => void hearAgain()} again={again} /></Page>;
  return <Page key={tab} title={info?.name ?? 'Class'} back={onBack} top={top}>{inside}
    <View style={[s.stack, { borderTopWidth: 1, borderColor: c.border, paddingTop: 14 }]}><Sure label="Delete this class" ask="Delete the sound, the words, the summary and the report of this class? It cannot be undone." yes="Delete" onYes={async () => { player.pause(); await desk.remove(id); onBack(); }} /></View></Page>;
}
