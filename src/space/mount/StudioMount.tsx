// L13 mount 2: the W2.4 studios (lane L2, PR #452) opened from the personalised Today cards, as in the V4+ prototype
// (next class → plan, Try this card → idea, roadmap teaser → roadmap, glance → overview). Behind the shared
// personalisedSpace flag: off or still loading → nothing loads or renders. Data and saving come through StudioDeps
// (service.ts); this file holds UI state only.
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Activity, ExpertisePack } from '../../curriculum';
import type { ApprovedAction } from '../../experience';
import { themeFor, type CoachTheme } from '../../identity';
import { coachingGlance } from '../../insights';
import { currentSetup, type BatchDraft, type ScenarioClient } from '../../possibilities';
import { GrowthStudio, Simulator } from '../../possibilities/ui';
import { buildRoadmap, markIdea, type IdeaHistory, type IdeaState, type MonthRoadmap, type SessionPlan } from '../../teaching';
import type { ClassSession } from '../../classes/model';
import type { Batch } from '../../roster/model';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { InsightsScreen, PlanStudio, RoadmapStudio, TryThisScreen } from '../ui';
import { useSpaceFlag } from './SpaceFlag';

export type StudioRoute =
  | { kind: 'plan'; sessionId?: string; batchId?: string; idea?: Activity }
  | { kind: 'tryThis' } | { kind: 'roadmap'; batchId: string } | { kind: 'insights' } | { kind: 'growth' } | { kind: 'simulator' };

export function studioRouteFor(a: ApprovedAction): StudioRoute | null {
  switch (a.type) {
    case 'open:plan': return { kind: 'plan', sessionId: a.sessionId };
    case 'open:tryThis': return { kind: 'tryThis' };
    case 'open:roadmap': return { kind: 'roadmap', batchId: a.batchId };
    case 'open:insights': return { kind: 'insights' };
    case 'open:possibilities': return { kind: 'growth' };
    default: return null;
  }
}

// theme: the coach's look (default V4 look); learnersByBatch: active learners per batch for the simulator's current setup.
export type StudioData = { coachId: string; pack: ExpertisePack; batches: Batch[]; sessions: ClassSession[]; history: IdeaHistory; now: Date; timezone: string; theme?: CoachTheme; learnersByBatch?: Record<string, number> };
type Res = { ok: boolean; error?: string };
export type StudioDeps = {
  load: () => Promise<StudioData>;
  savePlan: (plan: SessionPlan) => Promise<Res>;
  markIdea: (id: string, state: IdeaState, date: string) => Promise<Res>;
  approveRoadmap: (roadmap: MonthRoadmap, pack: ExpertisePack) => Promise<Res>;
  scenarios?: ScenarioClient | null; // the simulator saves scenarios itself through this client (owner-only table)
};

const dayOf = (d: Date, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const whenOf = (s: ClassSession | undefined, tz: string) => s ? new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(s.starts_at)).replace(/ (am|pm)$/i, m => m.toUpperCase()) : undefined;

type HostProps = { route: StudioRoute; deps: StudioDeps; onBack: () => void; onNewBatch?: (draft: BatchDraft) => void };
export function StudioHost(props: HostProps) {
  const flag = useSpaceFlag();
  return flag.ready && flag.enabled ? <StudioLive {...props} /> : null;
}

function StudioLive({ route: start, deps, onBack, onNewBatch }: HostProps) {
  const [route, setRoute] = useState<StudioRoute>(start);
  const [data, setData] = useState<StudioData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<IdeaHistory>([]);
  const [approved, setApproved] = useState<string[] | null>(null);
  const [approving, setApproving] = useState(false);
  useEffect(() => {
    let live = true; setFailed(false);
    deps.load().then(d => { if (live) { setData(d); setHistory(d.history); } }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (r: StudioRoute) => { setRoute(r); setSaved(false); setError(''); };
  const active = useMemo(() => data ? data.batches.filter(b => !b.archived_at) : [], [data]);
  const upcoming = useMemo(() => data ? data.sessions.filter(s => s.status !== 'cancelled' && Date.parse(s.starts_at) >= data.now.getTime()).sort((a, b) => a.starts_at.localeCompare(b.starts_at)) : [], [data]);
  const roadmap = useMemo(() => data && route.kind === 'roadmap' ? buildRoadmap({ pack: data.pack, batchId: route.batchId, sessions: data.sessions.filter(s => s.batch_id === route.batchId), now: data.now, timezone: data.timezone }) : null, [data, route]);

  if (failed) return <View style={s.page}>
    <Text accessibilityRole="alert" style={s.err}>Could not load this right now.</Text>
    <View style={s.line}>
      <Btn label="Try again" onPress={() => setAttempt(n => n + 1)} />
      <Btn label="Back" soft onPress={onBack} />
    </View>
  </View>;
  if (!data) return <View style={s.page}><Text accessibilityLiveRegion="polite" style={s.note}>Loading…</Text></View>;

  const back = route === start ? onBack : () => open(start);
  const today = dayOf(data.now, data.timezone);
  const notice = error ? <Text accessibilityRole="alert" style={s.err}>{error}</Text> : null;

  if (route.kind === 'plan') {
    const batchId = route.batchId ?? data.sessions.find(x => x.id === route.sessionId)?.batch_id ?? upcoming[0]?.batch_id ?? active[0]?.id;
    const batches = active.map(b => ({ id: b.id, name: b.name, when: whenOf(upcoming.find(x => x.batch_id === b.id), data.timezone) }));
    return <View>
      <PlanStudio pack={data.pack} batches={batches} batchId={batchId} idea={route.idea ?? null} saved={saved} onBack={back}
        onUse={p => {
          // The plan is for one class: the session the card named when it is this batch's, else the batch's next class.
          const own = data.sessions.find(x => x.id === route.sessionId && x.batch_id === p.batchId);
          const plan = { ...p, sessionId: p.sessionId ?? own?.id ?? upcoming.find(x => x.batch_id === p.batchId)?.id };
          setError(''); void deps.savePlan(plan).then(r => { if (r.ok) setSaved(true); else { setSaved(false); setError(r.error ?? 'Could not save. Try again.'); } }, () => setError('Could not save. Try again.')); }} />
      {notice}
    </View>;
  }
  if (route.kind === 'tryThis') {
    return <View>
      <TryThisScreen pack={data.pack} coachId={data.coachId} date={today} history={history} onBack={back}
        onMark={(id, state) => { setHistory(h => markIdea(h, id, state, today)); void deps.markIdea(id, state, today).then(r => { if (!r.ok) setError(r.error ?? 'Could not save. Try again.'); }, () => setError('Could not save. Try again.')); }}
        onAddToNextClass={idea => open({ kind: 'plan', batchId: upcoming[0]?.batch_id, idea })} />
      {notice}
    </View>;
  }
  if (route.kind === 'roadmap' && roadmap) {
    const name = active.find(b => b.id === route.batchId)?.name ?? '';
    return <RoadmapStudio pack={data.pack} roadmap={roadmap} batchName={name} approvedThemes={approved} approving={approving} error={error || undefined} onBack={back}
      onOpenPlan={() => open({ kind: 'plan', batchId: route.batchId })}
      onApprove={r => {
        setApproving(true); setError('');
        void deps.approveRoadmap(r, data.pack).then(res => { if (res.ok) setApproved(r.weeks.map(w => w.theme)); else setError(res.error ?? 'Could not approve. Try again.'); }, () => setError('Could not approve. Try again.'))
          .finally(() => setApproving(false));
      }} />;
  }
  const schedule = { batches: data.batches, sessions: data.sessions, now: data.now, timezone: data.timezone };
  const theme = data.theme ?? themeFor(null);
  if (route.kind === 'growth') {
    return <GrowthStudio enabled pack={data.pack} schedule={schedule} theme={theme} month={Number(today.slice(5, 7))}
      onTurnIntoBatch={d => onNewBatch?.(d)} onOpenSimulator={() => open({ kind: 'simulator' })} />;
  }
  if (route.kind === 'simulator') return <Simulator enabled setup={currentSetup({ schedule, learnersByBatch: data.learnersByBatch })} theme={theme} client={deps.scenarios ?? null} />;
  return <InsightsScreen glance={coachingGlance({ batches: data.batches, sessions: data.sessions, now: data.now, timezone: data.timezone })} onBack={back} />;
}

const Btn = ({ label, onPress, soft }: { label: string; onPress: () => void; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.btn, soft && s.soft]}>
    <Text style={soft ? s.softText : s.btnText}>{label}</Text>
  </Pressable>;

const s = StyleSheet.create({
  page: { gap: 12, padding: 16 },
  note: { color: c.muted, fontSize: 14 },
  err: { color: c.rose, fontSize: 14, lineHeight: 20, paddingHorizontal: 16, paddingVertical: 6 },
  line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { backgroundColor: c.white, minHeight: 44, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: c.black, fontWeight: '800' },
  soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' },
});
