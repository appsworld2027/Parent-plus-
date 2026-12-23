// The four V6 screens of this lane under the prototype's route names, and where unfinished setup opens.
// V6-R-13: after Confirm my week: building, the page snapshot, Make it yours, Today. V6-R-14: I'll add this later and Skip to Today always work.
// V6-R-23: Add a class from an empty day returns to that day. V6-ACT-34.
import React, { useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { invitedClasses } from '../../spaces/invitedClasses';
import { supabase } from '../../auth/client';
import { PACK_LOADERS } from '../../curriculum';
import { setOnboardingStep, checkHomeGate } from '../../onboarding/homeGate';
import { v6SubjectLabel } from '../../onboarding/v6Subjects';
import { createLibrary } from '../../library';
import { liveGateDeps } from '../../onboarding/HomeGateMount';
import { Btn, Stage, T } from '../../ui/v6/kit';
import { LookPreview, useLook } from '../../ui/v6/look';
import { useShell } from '../shell/context';
import type { LaneModule, V6Screen } from '../shell/lane';
import { coachFrom } from '../shell/V6Look';
import { setFacts, setWeek, useCoach, useWeekStore, type Coach } from './store';
import { ensurePage, liveSaveDeps } from './service';
import { saveWeek } from './save';
import { ScheduleScreen } from './ScheduleScreen';
import { ReviewScreen } from './ReviewScreen';
import { batchNames } from '../../staff/staffBatches';
import { assignedWeek } from './assigned';
import { BuildScreen, type Jobs } from './BuildScreen';
import { PageReadyScreen } from './PageReadyScreen';
import { DAYS, rowKey, type Day, type Sitting } from './week';

const merge = (have: Sitting[], more: Sitting[]) => [...new Map([...have, ...more].map(s => [`${s.day}|${rowKey(s)}`, s])).values()];
type Ready = { coach: Coach; academy: string; timezone: string; user: string; params: Record<string, string> };

/** The shell draws its own coach's background; until it knows this coach (the look lane), the subject's background is drawn here. */
function Themed({ children }: React.PropsWithChildren) {
  const { c } = useLook();
  return <Stage glow={c.glow} base={c.base}>{children}</Stage>;
}
/** Loads who the coach is, so words, colours and character are theirs on every screen. */
function withCoach(Screen: React.ComponentType<Ready>): V6Screen {
  return function WeekScreen({ params }) {
    const auth = useAuth(), user = auth.session?.user.id ?? '', shell = useShell(), { t, c } = useLook();
    const { coach, failed, retry } = useCoach(user);
    const who = useMemo(() => {
      if (!coach) return null;
      const base = coachFrom({ name: coach.name.trim().split(/\s+/)[0] ?? '', subjects: coach.expertise, gender: coach.gender });
      // V6 shows the subject as it was picked on Your profile ("Drawing & Art"); a subject from "Other" keeps its own label.
      return v6SubjectLabel(base.subject) ? base : { ...base, subjectName: createLibrary({ subject: base.home, subjectName: '' }).text(`b_profile.${base.home}` as never) };
    }, [coach]);
    if (coach && who && auth.academy) return <LookPreview coach={who}><Themed><Screen coach={coach} academy={auth.academy.id} timezone={auth.academy.timezone} user={user} params={params} /></Themed></LookPreview>;
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      {failed ? <><T style={{ textAlign: 'center' }}>{t('b_schedule.load-failed')}</T><Btn small title={t('build.try-again')} onPress={retry} /><Btn small title={t('b_schedule.i-ll-add-this-later')} onPress={() => shell.tab('today')} /></>
        : <ActivityIndicator accessibilityLabel={t('b_schedule.loading')} color={c.main} size="large" />}
    </View>;
  };
}
/** Skipping is an answer: the coach is not asked again at the next sign-in. */
const done = () => { if (supabase) void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'done'); };

function Schedule({ academy, timezone, user, params }: Ready) {
  const shell = useShell(), { week } = useWeekStore(user);
  const addDay = (DAYS as readonly string[]).includes(params.day ?? '') ? params.day as Day : null;
  const later = () => { done(); shell.tab('today'); };
  async function add(more: Sitting[]) {
    if (!addDay) { setWeek(now => merge(now, more)); return true; }
    const result = await saveWeek(academy, timezone, more, liveSaveDeps(academy, timezone)).catch(() => null);
    if (!result || result.failed) return false;
    if (more.some(s => s.day === addDay)) shell.back(); else shell.replace('classes', { day: more[0].day });
    return true;
  }
  return <ScheduleScreen academy={academy} addDay={addDay} added={addDay ? [] : week} onBack={shell.back} onLater={later} onAdd={add}
    onRead={found => { setWeek(now => merge(now, found)); shell.go('b_review'); }} onPreview={() => shell.go('b_review')} />;
}
function Review({ user }: Ready) {
  const shell = useShell(), { week } = useWeekStore(user);
  return <ReviewScreen week={week} onRemove={setWeek} onAdd={shell.back} onConfirm={() => shell.replace('build')} />;
}
function Build({ academy, timezone, user }: Ready) {
  const shell = useShell(), { week } = useWeekStore(user), { lib, coach } = useLook();
  // A coach who joined an academy was given their classes: nothing is made, and there is no page of their own to show (QA-DEF-13346).
  if (useAuth().academy?.role === 'coach') return <BuildScreen jobs={{ week: async () => ({ ...invitedClasses(), failed: 0, error: null }), plan: () => planReady(coach.home) }} onReady={() => shell.replace('personalise')} />;
  const jobs: Jobs = {
    page: async () => { const mine = await ensurePage(coach.subjectName, lib.themeText('page.about')); setFacts({ area: mine.values.area, age_group: mine.values.age_group }); },
    // With no week of their own (an invited coach) there is nothing to save: the classes they were given are counted.
    week: async () => {
      const deps = liveSaveDeps(academy, timezone);
      const result = week.length ? await saveWeek(academy, timezone, week, deps) : await assignedWeek({ sessionsFrom: deps.sessionsFrom, batches: async () => {
        const r = await batchNames(academy, async () => ({ data: await deps.batches(), error: null }));
        if (r.error) throw r.error; return r.data ?? [];
      } }, new Date());
      if (!result.failed) done(); return result;
    },
    plan: () => planReady(coach.home),
  };
  return <BuildScreen jobs={jobs} onReady={() => shell.replace('profprev')} />;
}
function Ready_({ coach, user }: Ready) {
  const shell = useShell(), { week, facts } = useWeekStore(user), { lib } = useLook();
  return <PageReadyScreen week={week} facts={facts} coachName={coach.callName || lib.text('profprev.coach-name', { name: coach.name.trim().split(/\s+/)[0] ?? '' })}
    onContinue={() => shell.go('personalise')} onSkip={() => shell.tab('today')} onCard={() => shell.go('card')} onWhatsApp={() => shell.go('wa')} onLibrary={() => shell.go('library')} />;
}
/** The next class has a plan when the subject's ready course loads and has lessons. */
export async function planReady(subject: string): Promise<boolean> {
  const load = PACK_LOADERS[subject as keyof typeof PACK_LOADERS] ?? PACK_LOADERS.general;
  return (await load()).sessionTemplates.length > 0;
}

export const lane: LaneModule = {
  screens: { b_schedule: withCoach(Schedule), b_review: withCoach(Review), build: withCoach(Build), profprev: withCoach(Ready_) },
  // Step 3 is not finished: an owner with no class and no student starts here instead of on an empty Today.
  start: async ({ academyId, role }) => (academyId && role === 'owner' && !(await checkHomeGate(liveGateDeps(academyId, role))).ready ? 'b_schedule' : null),
};
