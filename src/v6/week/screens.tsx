// The four V6 screens of this lane under the prototype's route names, and where unfinished setup opens.
// V6-R-13: after Confirm my week, or Save my classes for a first week: building, the page snapshot, Today. V6-R-14: I'll add this later and Skip always work.
// V6-R-23: Add a class from an empty day returns to that day. V6-ACT-34.
import { calledFrom, parentName } from '../shell/called';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { PACK_LOADERS } from '../../curriculum';
import { setOnboardingStep, checkHomeGate, takeStepThree } from '../../onboarding/homeGate';
import { firstNameFor } from '../../onboarding/academyNaming';
import { v6SubjectLabel } from '../../onboarding/v6Subjects';
import { createLibrary, type AppTextKey } from '../../library';
import { liveGateDeps } from '../../onboarding/HomeGateMount';
import { Btn, Stage } from '../../ui/v6/kit';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { LookPreview, useLook } from '../../ui/v6/look';
import { useShell, type Shell } from '../shell/context';
import { FullScreen, Page } from '../shell/Frame';
import type { LaneModule, V6Screen } from '../shell/lane';
import { useReturned } from '../shell/seen';
import { coachFrom } from '../shell/V6Look';
import { added, firstSaid, known, putAside, setFacts, setMissed, setWeek, together, useCoach, weekState, useKeptWeek, useWeekStore, type Coach } from './store';
import { keptAside, keptMaking, keptWeek } from './kept';
import { confirmWeek, type Visit } from './confirm';
import { ensurePage, keepWeekAhead, liveSaveDeps } from './service';
import { lookWeek, saveWeek, type SaveDeps, type SaveResult } from './save';
import { arrive, recordWays } from './arrive';
import { existingWeek } from './existing';
import { sendKeptSetups } from './setupRecord';
import { ScheduleScreen } from './ScheduleScreen';
import type { SheetWay } from './ClassSheet';
import { NameAgain } from './NameAgain';
import { useOpening } from '../../ui/v6/back';
import { useStill } from '../../ui/v6/still';
import { ReviewScreen } from './ReviewScreen';
import { batchNames } from '../../staff/staffBatches';
import { assignedWeek } from './assigned';
import { BuildScreen, type Jobs } from './BuildScreen';
import { pageAddress, PageReadyScreen } from './PageReadyScreen';
import { loadOwnPage } from '../parent/data';
import { pageFromWeek, type ParentPage } from '../parent/page';
import { useCode } from '../identity/Code';
import { useIdentity, type Identity } from '../identity/useIdentity';
import { DAYS, sameClass, stillMissing, type Day, type Sitting } from './week';

const merge = together;
type Ready = { coach: Coach; academy: string; timezone: string; user: string; params: Record<string, string> };

/** The shell draws its own coach's background; until it knows this coach (the look lane), the subject's background is drawn here. */
function Themed({ children }: React.PropsWithChildren) {
  const { c } = useLook();
  return <Stage glow={c.glow} base={c.base}>{children}</Stage>;
}
/** Loads who the coach is, so words, colours and character are theirs on every screen. */
function withCoach(Screen: React.ComponentType<Ready>, title?: AppTextKey): V6Screen {
  return function WeekScreen({ params }) {
    const auth = useAuth(), user = auth.session?.user.id ?? '', shell = useShell(), { t, c } = useLook();
    const { coach, failed, retry } = useCoach(user), kept = useKeptWeek(user), waits = !(coach && auth.academy && kept) && !failed, returned = useReturned(); useOpening(waits && !shell.behind);
    useEffect(() => { if (returned && !coach) retry(); }, [returned]); // eslint-disable-line react-hooks/exhaustive-deps -- once each time the connection is back (QA-DEF-14007)
    const who = useMemo(() => {
      if (!coach) return null;
      const base = coachFrom({ name: coach.name.trim().split(/\s+/)[0] ?? '', called: calledFrom(coach.callName, coach.name), subjects: coach.expertise, gender: coach.gender });
      // V6 shows the subject as it was picked on Your profile ("Drawing & Art"); a subject from "Other" keeps its own label.
      return v6SubjectLabel(base.subject) ? base : { ...base, subjectName: createLibrary({ subject: base.home, subjectName: '' }).text(`b_profile.${base.home}` as never) };
    }, [coach]);
    if (coach && who && auth.academy && kept) return <LookPreview coach={who}><Themed><Screen coach={coach} academy={auth.academy.id} timezone={auth.academy.timezone} user={user} params={params} /></Themed></LookPreview>;
    // V6 draws no loading or failure for the setup steps: its shimmer under the step's own title, and its card with the ways on (QA-DEF-13396).
    // Setup opened the app here: a Back pressed before the coach is known is answered by the step itself (QA-DEF-13585).
    if (failed) return <Page title={title ? t(title) : ''}><ErrorCard onRetry={retry} /><Btn title={t('b_schedule.i-ll-add-this-later')} onPress={() => shell.tab('today')} style={{ marginTop: 11 }} /></Page>;
    return title ? <Page title={t(title)}><Loading /></Page> : <FullScreen><Loading /></FullScreen>;
  };
}
/** Says where waiting students went, since the coach did not pick them. */
function useGrouped() {
  const shell = useShell(), { t } = useLook();
  return (result: SaveResult) => { const g = result.grouped; if (g) shell.toast(t(g.count === 1 ? 'b_schedule.grouped-one' : 'b_schedule.grouped', { count: g.count, name: g.name })); };
}
/** Skipping is an answer: the coach is not asked again at the next sign-in. */
const done = () => { if (supabase) void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'done'); };

/** V6 empties what is behind when the week is confirmed (QA-DEF-13510); Building has its own Back to the classes. */
const build = (shell: Pick<Shell, 'tab' | 'replace'>) => { shell.tab('today'); shell.replace('build'); };
/** The step before Building: Your week while something waits there; else those are real classes: made just now, or given by the academy. */
const beforeBuild = (shell: Pick<Shell, 'tab' | 'go'>, waits: boolean) => { if (!waits) return shell.tab('classes'); shell.tab('today'); shell.go('b_schedule'); shell.go('b_review'); };

function Schedule({ academy, timezone, user, params }: Ready) {
  const shell = useShell(), { week, making, saved, unfinished } = useWeekStore(user), say = useGrouped(), still = useStill(), there = merge(merge(saved, unfinished), making);
  const addDay = (DAYS as readonly string[]).includes(params.day ?? '') ? params.day as Day : null;
  // Setup opened the app here, so step 2 is not behind this screen: Back shows it again (QA-DEF-13334).
  const [naming, setNaming] = useState(false), role = useAuth().academy?.role, first = !shell.behind && !addDay && role === 'owner';
  // What a new class is compared with (V6-R-59, 63). Not known: nothing is said about it, and a week from the sheet is shown before it is saved.
  const [real, setReal] = useState<Sitting[] | null>(null);
  useEffect(() => { let here = true; existingWeek(liveSaveDeps(academy, timezone), new Date(), timezone).then(w => { if (here) setReal(w); }, () => undefined); return () => { here = false; }; }, [academy, timezone]);
  const later = () => { done(); shell.tab('today'); };
  async function add(more: Sitting[]) {
    more = more.map(s => ({ ...s, way: 'manual' as const, ...(addDay && weekState().unfinished.some(b => sameDay(b) === sameDay(s) && b.owed) ? { owed: true as const } : {}) })); if (!addDay) { setWeek(now => merge(now, more)); return true; }
    const result = await saveWeek(academy, timezone, more, liveSaveDeps(academy, timezone), { byHand: true, still: still(), into: firstSaid() }).catch(() => null);
    if (result) void recordWays({ user, academy, created: result.created });
    if (!result || result.failed) { if (result) added(result.real ?? [], (result.partly ?? []).filter(s => s.owed)); /* saved again, here or later, it is told of when its last week is there */ return false; }
    added(result.real ?? [], []);
    if (result.left) return 'left';
    if (result.nothingNew) return 'there'; if (result.holiday && !result.sessions) return 'holiday';
    say(result);
    if (more.some(s => s.day === addDay)) shell.back(); else shell.replace('classes', { day: more[0].day });
    return result.startsLater ?? true;
  }
  if (naming) return <NameAgain academy={academy} onBack={() => setNaming(false)} />;
  function read(found: Sitting[], way: SheetWay) {
    const to = arrive({ week, real: real && merge(real, there), found, way }); if (!to.next) return false;
    setWeek(now => merge(now, to.week)); setMissed([]); if (to.next === 'build') build(shell); else shell.go('b_review'); return true;
  }
  return <ScheduleScreen academy={academy} addDay={addDay} added={addDay ? [] : week} week={addDay ? real ?? [] : merge(merge(real ?? [], there), week)} onBack={shell.back} onTitleBack={first ? () => setNaming(true) : undefined} onLater={later} onAdd={add}
    onRead={read} onRemove={takeOff(week)} onPreview={() => shell.go('b_review')} />;
}
const sameDay = (s: Sitting) => `${s.day}|${sameClass(s)}`;
/** What a save took meanwhile, or added, is not touched (F1). */
const takeOff = (week: Sitting[]) => (left: Sitting[]) => { const gone = week.filter(s => !left.includes(s)).map(sameDay); setWeek(now => now.filter(s => !gone.includes(sameDay(s)))); };
function Review({ user, academy, timezone }: Ready) {
  const shell = useShell(), { week, making, saved, unfinished, untold, unsure, missed } = useWeekStore(user), nothingWaits = !week.length && !unfinished.length && !making.length && saved.length > 0;
  // The app was closed while the week was saved: the weeks that are there tell what was made and what is not finished (F1, S2-1). Not read: nothing is said, and Confirm asks for them again.
  useEffect(() => { let here = true; if (unsure) lookWeek(academy, timezone, weekState().making, liveSaveDeps(academy, timezone)).then(r => { if (!here || !weekState().unsure) return; known(r.real ?? [], r.partly ?? []); void recordWays({ user, academy, created: r.created }); }, () => undefined); return () => { here = false; }; }, [unsure, academy, timezone, user]);
  // Coming back after Confirm: those classes exist now and are looked after under Classes, not here.
  useEffect(() => { if (nothingWaits) shell.replace('classes'); }, [nothingWaits]); // eslint-disable-line react-hooks/exhaustive-deps
  if (nothingWaits) return null;
  return <ReviewScreen week={week} missed={stillMissing(missed, week)} there={untold} making={making} unsure={unsure} unfinished={unfinished} onRemove={takeOff(week)} onAdd={() => shell.go('b_schedule')} onConfirm={() => build(shell)} />;
}
function Build({ academy, timezone, user }: Ready) {
  const shell = useShell(), { week, making, unfinished } = useWeekStore(user), { lib, coach } = useLook(), say = useGrouped(), still = useStill(), visit = useRef<Visit>({});
  // A coach who joined an academy was given their classes: nothing is made, and there is no page of their own to show (QA-DEF-13346).
  const given = (deps: SaveDeps) => assignedWeek({ sessionsFrom: deps.sessionsFrom, batches: async () => {
    const r = await batchNames(academy, async () => ({ data: await deps.batches(), error: null }));
    if (r.error) throw r.error; return r.data ?? [];
  } }, new Date(), timezone);
  const joined = useAuth().academy?.role === 'coach', edit = () => beforeBuild(shell, !joined && week.length + making.length + unfinished.length > 0);
  if (joined) return <BuildScreen onBack={edit} jobs={{ week: () => given(liveSaveDeps(academy, timezone)), plan: () => planReady(coach.home) }} onReady={() => shell.replace('personalise')} onLater={() => shell.replace('personalise')} />;
  const jobs: Jobs = {
    page: async () => { const mine = await ensurePage(coach.subjectName, lib.themeText('page.about')); setFacts({ area: mine.values.area, age_group: mine.values.age_group }); },
    // With no week of their own (an invited coach) there is nothing to save: the classes they were given are counted.
    week: async () => {
      const deps = liveSaveDeps(academy, timezone);
      const here = still(), result = await confirmWeek(visit.current, here, (week, how) => saveWeek(academy, timezone, week, deps, how)) ?? await given(deps);
      void recordWays({ user, academy, created: result.created }); // also what a save that failed half way, or that the coach left, did make
      if (result.holiday) putAside(); /* nothing to do about it now: it waits under Classes */ if (!result.failed && !result.stopped) { done(); if (here()) say(result); }
      return result;
    },
    plan: () => planReady(coach.home),
  };
  return <BuildScreen onBack={edit} jobs={jobs} onReady={() => shell.replace('profprev', { from: 'build' })} onLater={() => { putAside(); shell.tab('today'); }} />;
}
/** Not read yet, or not open to parents: no address, so no code that a phone could read (QA-DEF-13449). */
const CLOSED = { url: null, origin: '', names: [] as string[] } as unknown as Identity;
function Ready_({ coach, user, params }: Ready) {
  const shell = useShell(), { week, making, unfinished, saved, facts } = useWeekStore(user), look = useLook(), { lib } = look, built = params.from === 'build', code = useCode(useIdentity().data ?? CLOSED), [own, setOwn] = useState<ParentPage | null>(null);
  // Right after Building it is the week just saved; opened later, the page as it stands on the server.
  useEffect(() => { let here = true; if (!built) loadOwnPage().then(p => { if (here) setOwn(p); }, () => undefined); return () => { here = false; }; }, [built]);
  const page = own ?? pageFromWeek({ week: merge(saved, week), facts, coach: look.coach, address: pageAddress() });
  return <PageReadyScreen page={page} code={code.ok ? code.svg : null} coachName={parentName({ name: firstNameFor(coach.name) || coach.name.trim().split(/\s+/)[0] || '', called: calledFrom(coach.callName, coach.name) }, lib.text)}
    onBack={built ? () => beforeBuild(shell, week.length + making.length + unfinished.length > 0) : shell.back} onEdit={() => shell.go('personalise')} onDone={() => shell.tab('today')} onCard={() => shell.go('card')} onWhatsApp={() => shell.go('wa')} />;
}
/** The next class has a plan when the subject's ready course loads and has lessons. */
export async function planReady(subject: string): Promise<boolean> {
  const load = PACK_LOADERS[subject as keyof typeof PACK_LOADERS] ?? PACK_LOADERS.general;
  return (await load()).sessionTemplates.length > 0;
}

/** `start` is told the academy, not its time zone; classes are written in the academy's own time. */
async function timezoneOf(academy: string): Promise<string> {
  const r = await supabase!.from('academies').select('timezone').eq('id', academy).maybeSingle();
  if (r.error) throw r.error;
  return (r.data as { timezone?: string } | null)?.timezone || 'Asia/Kolkata';
}
export const lane: LaneModule = {
  screens: { b_schedule: withCoach(Schedule, 'b_schedule.tell-us-when-you-teach'), b_review: withCoach(Review, 'common.your-week'), build: withCoach(Build, 'build.building-your-coaching-space'), profprev: withCoach(Ready_, 'profprev.your-coaching-page-is-ready') },
  // Step 3 is not finished: an owner with no class and no student starts here instead of on an empty Today.
  start: async ({ userId, academyId, role }) => {
    void sendKeptSetups(userId); // what the server has not heard yet (V6-R-57)
    const next = takeStepThree(userId); if (!academyId || role !== 'owner') return null;
    // Asked at every opening, so this is where the weekly classes are kept ahead; it never holds the screen back, and no waiting week holds it up (QA-DEF-14990).
    const making = await keptMaking(userId), ahead = () => { void timezoneOf(academyId).then(zone => keepWeekAhead(academyId, zone, making)).catch(() => undefined); };
    // A week typed and not yet saved comes first: the coach confirms it, and nothing typed is lost. Put aside, it waits under Classes.
    if ((await keptWeek(userId)).length || making.length) { ahead(); return (await keptAside(userId)) ? null : 'b_review'; }
    if (next) return 'b_schedule';
    const gate = liveGateDeps(academyId, role);
    if (!(await checkHomeGate(gate)).ready) return 'b_schedule';
    ahead(); return null;
  },
};
