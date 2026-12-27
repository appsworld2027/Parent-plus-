// L13 mount 2: the W2.4 studios (lane L2, PR #452) opened from the personalised Today cards, as in the V4+ prototype
// (next class → plan, Try this card → idea, roadmap teaser → roadmap, glance → overview). Behind the shared
// personalisedSpace flag: off or still loading → nothing loads or renders. Data and saving come through StudioDeps
// (service.ts); this file holds UI state only.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { getPack, type Activity, type ExpertisePack, type Level, type PackCode } from '../../curriculum';
import type { ApprovedAction } from '../../experience';
import { themeFor, type CoachTheme } from '../../identity';
import { coachingGlance } from '../../insights';
import { CoachingOverview, type OverviewInput } from '../../insights/ui';
import { currentSetup, type BatchDraft, type ScenarioClient } from '../../possibilities';
import { GrowthStudio, Simulator } from '../../possibilities/ui';
import { buildRoadmap, markIdea, nextSuggestion, type IdeaHistory, type IdeaState, type MonthRoadmap, type SessionPlan } from '../../teaching';
import type { ClassSession } from '../../classes/model';
import type { Batch } from '../../roster/model';
import { ScheduleChangeV4plus } from '../../classes/ScheduleChangeV4plus';
import type { ReplacementSlot } from '../../classes/replacementSlots';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { reuseTargets, roadmapRowPlan, type Safety } from '../studio';
import { continuityNote, nextRoadmapFor, taughtSessionIds } from '../continuity';
import { InsightsScreen, PlanStudio, RoadmapStudio, SavedIdeasScreen, TryThisScreen } from '../ui';
import { useSpaceFlag } from './SpaceFlag';
import { TrialRequestsPanel } from '../../trials/TrialRequestsPanel';

export type StudioRoute =
  | { kind: 'plan'; sessionId?: string; batchId?: string; idea?: Activity; fromRoadmap?: { templateId: string; label: string } }
  | { kind: 'tryThis'; ideaId?: string } | { kind: 'saved' } | { kind: 'roadmap'; batchId: string } | { kind: 'insights' } | { kind: 'scheduleChange'; sessionId: string } | { kind: 'growth' } | { kind: 'simulator' };

export function studioRouteFor(a: ApprovedAction): StudioRoute | null {
  switch (a.type) {
    case 'open:plan': return { kind: 'plan', sessionId: a.sessionId };
    case 'open:tryThis': return { kind: 'tryThis', ideaId: a.activityId };
    case 'open:roadmap': return { kind: 'roadmap', batchId: a.batchId };
    case 'open:insights': return { kind: 'insights' };
    case 'open:possibilities': return { kind: 'growth' };
    default: return null;
  }
}

// pack: the coach's primary pack (Try this); packOf: each batch's own pack (persona.batchExpertise), used for its plans and roadmap.
// theme: the coach's look (default V4 look); learnersByBatch: active learners per batch for the simulator's current setup.
export type StudioData = { coachId: string; pack: ExpertisePack; batches: Batch[]; sessions: ClassSession[]; history: IdeaHistory; now: Date; timezone: string; packOf?: Record<string, PackCode>; theme?: CoachTheme; learnersByBatch?: Record<string, number>;
  holidays?: { on_date: string; name: string }[]; holidaysUnavailable?: boolean; // the coach's own holidays (VIS-07); national fixed-date ones are always skipped
  lastApproved?: Record<string, SessionPlan> }; // 11.12: each batch's last approved plan (advisory)

export const UNSAFE_APPROVE = 'Some classes in this roadmap do not fit your group’s age or equipment yet. Open a class plan to add them, use it, then approve. Nothing was shared with families.';
type Res = { ok: boolean; error?: string };
export type OverviewExtras = Pick<OverviewInput, 'attendance' | 'enrolments' | 'fees' | 'parentConnections'> & { history: ClassSession[] };
export type StudioDeps = {
  load: () => Promise<StudioData>;
  savePlan: (plan: SessionPlan) => Promise<Res>;
  // 11.11: the STORED approved plan of a class (what is copied, not what is on screen) and the draft copy into another class.
  loadSavedIdeas?: (page: number) => Promise<{ ok: boolean; ids: string[]; more: boolean; error?: string }>; // 12.06: "Your saved ideas", newest first, 25 a page
  loadApprovedPlan?: (sessionId: string) => Promise<{ id: string; plan: SessionPlan } | null>;
  reusePlan?: (sourceId: string, target: { batchId: string; sessionId: string; pack: PackCode }) => Promise<Res>;
  markIdea: (id: string, state: IdeaState, date: string) => Promise<Res>;
  approveRoadmap: (roadmap: MonthRoadmap, pack: ExpertisePack) => Promise<Res>;
  // L13 mount 6a: what L12's CoachingOverview needs beyond StudioData; history = every class of the academy (milestones).
  loadOverview?: () => Promise<OverviewExtras>;
  scenarios?: ScenarioClient | null; // the simulator saves scenarios itself through this client (owner-only table)
};

const dayOf = (d: Date, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const upperAmPm = (t: string) => t.replace(/ (am|pm)$/i, m => m.toUpperCase());
// VIS-05 #2: the prototype shows the time range ("4:00 PM–5:00 PM"); the end is added when the class has one.
const whenOf = (s: ClassSession | undefined, tz: string) => {
  if (!s) return undefined;
  const start = upperAmPm(new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(s.starts_at)));
  if (!s.ends_at) return start;
  return `${start}–${upperAmPm(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(s.ends_at)))}`;
};

// role: who is signed in. The coaching overview reads academy-wide data, so a staff coach sees the glance bars only (QA P145, D-V4P-L1-10).
type HostProps = { route: StudioRoute; deps: StudioDeps; onBack: () => void; onNewBatch?: (draft: BatchDraft) => void; onChooseSlot?: (slot: ReplacementSlot) => void; role?: 'owner' | 'admin' | 'coach'; academy?: string; academyName?: string }; // academy: when given, Explore (growth) also hosts Trial requests (FB19 C34)
export function StudioHost(props: HostProps) {
  const flag = useSpaceFlag();
  return flag.ready && flag.enabled ? <StudioLive {...props} /> : null;
}

function StudioLive({ route: start, deps, onBack, onNewBatch, onChooseSlot, role = 'coach', academy, academyName }: HostProps) {
  const [route, setRoute] = useState<StudioRoute>(start);
  const [data, setData] = useState<StudioData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<IdeaHistory>([]);
  const [approved, setApproved] = useState<string[] | null>(null);
  const [approving, setApproving] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true; setFailed(false);
    deps.load().then(d => { if (live) { setData(d); setHistory(d.history); } }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  // Age group and equipment the coach gave in the plan studio, per batch, for this visit (no batch store exists yet).
  const [safetyOf, setSafetyOf] = useState<Record<string, Safety>>({});
  const lastSafety = useRef<Safety | null>(null);
  const open = (r: StudioRoute) => { setRoute(r); setSaved(false); setError(''); setNote(''); };
  const packFor = (batchId?: string): ExpertisePack => { const code = batchId ? data?.packOf?.[batchId] : undefined; return code ? getPack(code) : data!.pack; };
  const active = useMemo(() => data ? data.batches.filter(b => !b.archived_at) : [], [data]);
  const upcoming = useMemo(() => data ? data.sessions.filter(s => s.status !== 'cancelled' && Date.parse(s.starts_at) >= data.now.getTime()).sort((a, b) => a.starts_at.localeCompare(b.starts_at)) : [], [data]);
  // 13.09: the roadmap of the four weeks just gone (classes already taught) lets the next roadmap continue from them.
  const [continued, setContinued] = useState<string[]>([]);
  const [adaptOpen, setAdaptOpen] = useState(false); // the Adapt panel stays open while the roadmap is rebuilt under it
  const [levelOf, setLevelOf] = useState<Record<string, Level | undefined>>({});
  const DAY_MS = 86_400_000;
  const roadmaps = useMemo(() => {
    if (!data || route.kind !== 'roadmap') return null;
    const batchId = route.batchId, pack = packFor(batchId), safety = safetyOf[batchId] ?? {}, sessions = data.sessions.filter(x => x.batch_id === batchId);
    const base = { pack, ...safety, level: levelOf[batchId], batchId, sessions, timezone: data.timezone };
    const fresh = buildRoadmap({ ...base, now: data.now });
    const previous = buildRoadmap({ ...base, now: new Date(data.now.getTime() - 28 * DAY_MS) });
    const taught = taughtSessionIds(sessions, batchId, data.now).filter(id => previous.weeks.some(w => w.sessions.some(x => x.sessionId === id)));
    const next = taught.length ? nextRoadmapFor({ previous, pack, sessions, taughtSessionIds: taught, now: data.now, timezone: data.timezone, ageBand: safety.ageBand, level: levelOf[batchId] }) : null;
    return { fresh, next, taught: taught.length };
  }, [data, route, safetyOf, levelOf]); // eslint-disable-line react-hooks/exhaustive-deps
  const roadmap = roadmaps ? (route.kind === 'roadmap' && continued.includes(route.batchId) && roadmaps.next ? roadmaps.next : roadmaps.fresh) : null;
  // 11.12: per batch, the "follows" line and the template the engine suggests next (the plan studio's first suggestion).
  const continuityOf = useMemo(() => {
    if (!data || route.kind !== 'plan') return undefined;
    const out: Record<string, { note: string; templateId?: string }> = {};
    for (const b of data.batches.filter(x => !x.archived_at)) {
      const pack = packFor(b.id), sf = safetyOf[b.id] ?? {};
      const own = data.sessions.filter(x => x.batch_id === b.id);
      const sessionId = (own.filter(x => x.status !== 'cancelled' && Date.parse(x.starts_at) >= data.now.getTime()).sort((a, c) => a.starts_at.localeCompare(c.starts_at))[0])?.id;
      const roadmap = buildRoadmap({ pack, ...sf, batchId: b.id, sessions: own, now: data.now, timezone: data.timezone });
      const input = { pack, minutes: 60, roadmap: roadmap.weeks.length ? roadmap : null, sessionId, lastApproved: data.lastApproved?.[b.id] ?? null, ...sf, batchId: b.id };
      const note = continuityNote(input);
      if (!note) continue;
      try { out[b.id] = { note, templateId: nextSuggestion(input).plan.templateId }; } catch { out[b.id] = { note }; }
    }
    // 13.05: a roadmap row opens the plan of THAT class (its template), whatever the batch's next suggestion is.
    if (route.fromRoadmap && route.batchId) out[route.batchId] = { note: `From your roadmap · ${route.fromRoadmap.label}`, templateId: route.fromRoadmap.templateId };
    return out;
  }, [data, route, safetyOf]); // eslint-disable-line react-hooks/exhaustive-deps

  // 11.11: copy the STORED approved plan (never the one on screen) as a draft to each other batch of the same subject. The
  // safety gate runs again on that stored plan for every target; one it does not fit is never given a draft.
  async function reuse(plan: SessionPlan, ids: string[], shown: { id: string; pack: ExpertisePack; ageBand?: Safety['ageBand']; equipment?: string[] }[]) {
    // The plan on screen carries no class yet: it is the class the card named when it is this batch's, else the batch's next class.
    const sessionId = plan.sessionId ?? (route.kind === 'plan' ? data?.sessions.find(x => x.id === route.sessionId && x.batch_id === plan.batchId)?.id : undefined) ?? upcoming.find(x => x.batch_id === plan.batchId)?.id;
    if (busy || !sessionId || !deps.loadApprovedPlan || !deps.reusePlan || !data) return;
    setBusy(true); setError(''); setNote('');
    try {
      const src = await deps.loadApprovedPlan(sessionId);
      if (!src) { setError('Use this plan first, then reuse it.'); return; }
      const targets = shown.filter(b => ids.includes(b.id));
      const safe = new Set(reuseTargets(src.plan, packFor(plan.batchId), targets));
      let done = 0, failed = 0, skipped = 0, unsafe = 0;
      for (const id of ids) {
        if (!safe.has(id)) { unsafe++; continue; }
        const next = upcoming.find(x => x.batch_id === id);
        if (!next) { skipped++; continue; }
        const r = await deps.reusePlan(src.id, { batchId: id, sessionId: next.id, pack: plan.pack }).catch(() => ({ ok: false }));
        if (r.ok) done++; else failed++;
      }
      const n = (k: number) => `${k} other batch${k === 1 ? '' : 'es'}`;
      setNote(`Saved as a draft for ${n(done)}.${skipped ? ' Batches without an upcoming class were skipped.' : ''}${unsafe ? ` Not copied to ${n(unsafe)}: the saved plan does not fit its age group or equipment.` : ''}`);
      if (failed) setError(`${n(failed)} could not be saved. Try again.`);
    } catch { setError('Could not reuse the plan. Try again.'); } finally { setBusy(false); }
  }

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
    // An idea belongs to the primary pack: only batches of that pack can take it (QA P145 MEDIUM 3).
    const fits = active.filter(b => !route.idea || packFor(b.id).code === data.pack.code);
    const batchId = route.batchId ?? data.sessions.find(x => x.id === route.sessionId)?.batch_id ?? upcoming.find(x => fits.some(b => b.id === x.batch_id))?.batch_id ?? fits[0]?.id;
    const batches = fits.map(b => ({ id: b.id, name: b.name, pack: packFor(b.id), ...safetyOf[b.id], when: whenOf(upcoming.find(x => x.batch_id === b.id), data.timezone) }));
    if (!batches.length) return <View style={s.page}>
      <Text accessibilityRole="alert" style={s.err}>{`None of your batches teaches ${data.pack.label.toLowerCase()} yet, so this idea has no class to join.`}</Text>
      <Btn label="Back" soft onPress={back} />
    </View>;
    return <View>
      <PlanStudio pack={packFor(batchId)} batches={batches} batchId={batchId} idea={route.idea ?? null} saved={saved} onBack={back} continuityOf={continuityOf} message={note} busy={busy}
        onReuse={deps.loadApprovedPlan && deps.reusePlan ? (p, ids) => { void reuse(p, ids, batches); } : undefined}
        onSafety={next => { lastSafety.current = next; }}
        onUse={p => {
          if (p.batchId && lastSafety.current) { const sf = lastSafety.current; setSafetyOf(m => ({ ...m, [p.batchId!]: sf })); }
          // The plan is for one class: the session the card named when it is this batch's, else the batch's next class.
          const own = data.sessions.find(x => x.id === route.sessionId && x.batch_id === p.batchId);
          const plan = { ...p, sessionId: p.sessionId ?? own?.id ?? upcoming.find(x => x.batch_id === p.batchId)?.id };
          setError(''); void deps.savePlan(plan).then(r => { if (r.ok) setSaved(true); else { setSaved(false); setError(r.error ?? 'Could not save. Try again.'); } }, () => setError('Could not save. Try again.')); }} />
      {notice}
    </View>;
  }
  if (route.kind === 'tryThis') {
    return <View>
      <TryThisScreen pack={data.pack} coachId={data.coachId} date={today} history={history} ideaId={route.ideaId} onBack={back}
        onOpenSaved={deps.loadSavedIdeas ? () => open({ kind: 'saved' }) : undefined}
        onMark={(id, state) => { setHistory(h => markIdea(h, id, state, today)); void deps.markIdea(id, state, today).then(r => { if (!r.ok) setError(r.error ?? 'Could not save. Try again.'); }, () => setError('Could not save. Try again.')); }}
        onAddToNextClass={idea => open({ kind: 'plan', batchId: upcoming.find(x => packFor(x.batch_id).code === data.pack.code)?.batch_id, idea })} />
      {notice}
    </View>;
  }
  if (route.kind === 'saved' && deps.loadSavedIdeas) {
    const packs = [...new Map([data.pack, ...active.map(b => packFor(b.id))].map(p => [p.code, p])).values()];
    return <SavedIdeasScreen packs={packs} load={deps.loadSavedIdeas} onBack={() => open({ kind: 'tryThis' })} onOpen={idea => open({ kind: 'tryThis', ideaId: idea.id })} />;
  }
  if (route.kind === 'roadmap' && roadmap) {
    const name = active.find(b => b.id === route.batchId)?.name ?? '';
    const pack = packFor(route.batchId); const safety = safetyOf[route.batchId] ?? {};
    return <View>{data.holidaysUnavailable ? <Text accessibilityRole="alert" style={s.err}>Your holidays could not be loaded, so this roadmap may include a holiday. Check the dates before you approve.</Text> : null}<RoadmapStudio key={`${route.batchId}:${continued.includes(route.batchId)}:${safety.ageBand ?? ''}:${levelOf[route.batchId] ?? ''}`} level={levelOf[route.batchId]} adaptOpen={adaptOpen}
      onAdapt={a => { setAdaptOpen(true); setSafetyOf(m => ({ ...m, [route.batchId]: { ...m[route.batchId], ageBand: a.ageBand } })); setLevelOf(m => ({ ...m, [route.batchId]: a.level })); setContinued(c => c.filter(x => x !== route.batchId)); setApproved(null); setError(''); }} pack={pack} roadmap={roadmap} batchName={name} holidays={data.holidays} ageBand={safety.ageBand} equipment={safety.equipment} approvedThemes={approved} approving={approving} error={error || undefined} onBack={back}
      continuedNote={continued.includes(route.batchId) && roadmaps?.next ? `Continues from your last four weeks: ${roadmaps.next.continuedFrom.completedWeeks} of ${roadmaps.fresh.weeks.length} weeks taught, the rest carried over.` : undefined}
      onContinue={roadmaps?.next && !continued.includes(route.batchId) ? () => { setContinued(c => [...c, route.batchId]); setApproved(null); } : undefined}
      onOpenPlan={p => open({ kind: 'plan', batchId: route.batchId, sessionId: p.sessionId, fromRoadmap: p.sessionId ? { templateId: p.templateId, label: roadmap.weeks.flatMap(w => w.sessions).find(x => x.sessionId === p.sessionId)?.label ?? 'this class' } : undefined })}
      onApprove={r => {
        // QA P145 HIGH 1: never approve or share a roadmap with a class that does not fit the group (fail closed).
        if (r.weeks.some(w => w.sessions.some(x => roadmapRowPlan(r, x.sessionId, pack, safety).kind === 'unsafe'))) { setError(UNSAFE_APPROVE); return; }
        setApproving(true); setError('');
        void deps.approveRoadmap(r, pack).then(res => { if (res.ok) setApproved(r.weeks.map(w => w.theme)); else setError(res.error ?? 'Could not approve. Try again.'); }, () => setError('Could not approve. Try again.'))
          .finally(() => setApproving(false));
      }} /></View>;
  }
  const schedule = { batches: data.batches, sessions: data.sessions, now: data.now, timezone: data.timezone };
  const theme = data.theme ?? themeFor(null);
  if (route.kind === 'scheduleChange') {
    return <View>
      {data.holidaysUnavailable ? <Text accessibilityRole="alert" style={s.err}>Your holidays could not be loaded, so a suggested day may be a holiday. Check before you choose.</Text> : null}
      <ScheduleChangeV4plus enabled theme={theme} input={{ now: data.now, timezone: data.timezone, batches: data.batches, sessions: data.sessions, holidays: data.holidays ?? [], sessionId: route.sessionId }}
        onChoose={slot => onChooseSlot?.(slot)} />
    </View>;
  }
  if (route.kind === 'growth') {
    return <View>
      <GrowthStudio enabled pack={data.pack} schedule={schedule} theme={theme} month={Number(today.slice(5, 7))}
        onTurnIntoBatch={d => onNewBatch?.(d)} onOpenSimulator={() => open({ kind: 'simulator' })} />
      {academy ? <TrialRequestsPanel academy={academy} academyName={academyName ?? 'Your academy'} batches={data.batches} /> : null}
    </View>;
  }
  if (route.kind === 'simulator') return <Simulator enabled setup={currentSetup({ schedule, learnersByBatch: data.learnersByBatch })} theme={theme} client={deps.scenarios ?? null} />;
  return <View>
    <InsightsScreen glance={coachingGlance({ batches: data.batches, sessions: data.sessions, now: data.now, timezone: data.timezone })} onBack={back}
      accent={data.theme?.accent} onExplore={() => open({ kind: 'growth' })} />
    {role === 'owner' || role === 'admin' ? <OverviewSection deps={deps} data={data} theme={theme} /> : null}
  </View>;
}

// L12's milestones, class numbers and time estimate under L2's weekday bars (prototype 'overview'). Fail closed: a failed
// load says so instead of showing empty numbers.
function OverviewSection({ deps, data, theme }: { deps: StudioDeps; data: StudioData; theme: CoachTheme }) {
  const [extras, setExtras] = useState<OverviewExtras | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    if (!deps.loadOverview) { setFailed(true); return; }
    deps.loadOverview().then(x => { if (live) setExtras(x); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per opening (the app rebuilds deps on each render)
  if (failed) return <Text accessibilityRole="alert" style={s.err}>Could not load your milestones and class numbers.</Text>;
  if (!extras) return null;
  return <CoachingOverview enabled hideTitle theme={theme} input={{ now: data.now, timezone: data.timezone, batches: data.batches, sessions: extras.history,
    attendance: extras.attendance, enrolments: extras.enrolments, fees: extras.fees, parentConnections: extras.parentConnections }} />;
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
