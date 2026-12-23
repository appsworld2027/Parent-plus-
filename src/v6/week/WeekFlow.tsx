// Step 3 to the page snapshot, and Add a class. V6-R-13: after Confirm my week: building, the page snapshot, Make it yours, Today.
// V6-ACT-34 (finish a step). V6-R-14: I'll add this later and Skip to Today always work.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { PACK_LOADERS } from '../../curriculum/registry';
import { createLibrary } from '../../library';
import { Btn, Stage, T, v6 } from '../../ui/v6/kit';
import { loadCoachFacts, liveSaveDeps, ensurePage } from './service';
import { saveWeek, type SaveDeps } from './save';
import { useLook, type Coach, type Look } from './look';
import { ScheduleScreen } from './ScheduleScreen';
import { ReviewScreen } from './ReviewScreen';
import { BuildScreen, type Jobs } from './BuildScreen';
import { PageReadyScreen, type PageFacts } from './PageReadyScreen';
import { rowKey, type Day, type Sitting } from './week';

const merge = (have: Sitting[], more: Sitting[]) => [...new Map([...have, ...more].map(s => [`${s.day}|${rowKey(s)}`, s])).values()];

function useCoach() {
  const [coach, setCoach] = useState<Coach | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(() => { setFailed(false); loadCoachFacts().then(setCoach).catch(() => setFailed(true)); }, []);
  useEffect(load, [load]);
  return { coach, failed, retry: load };
}
function Waiting({ failed, retry, onSkip }: { failed: boolean; retry: () => void; onSkip: () => void }) {
  const lib = useMemo(() => createLibrary({ subject: 'drawing', subjectName: '' }), []);
  return <Stage testID="v6-week-wait" glow={v6.glow} base={v6.base}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
    {failed ? <><T style={{ textAlign: 'center' }}>{lib.text('b_schedule.load-failed')}</T><Btn small title={lib.text('build.try-again')} onPress={retry} /><Btn small title={lib.text('b_schedule.i-ll-add-this-later')} onPress={onSkip} /></>
      : <ActivityIndicator accessibilityLabel={lib.text('b_schedule.loading')} color={v6.main} size="large" />}
  </View></Stage>;
}

export type WeekFlowProps = {
  academyId: string; timezone: string;
  /** Back from the first screen. */ onBack: () => void;
  /** Today, from "I'll add this later" or "Skip to Today". */ onToday: () => void;
  /** Make it yours (screen 09). */ onPersonalise: () => void;
  onCard?: () => void; onWhatsApp?: () => void; onLibrary?: () => void;
  deps?: SaveDeps;
};
export function WeekFlow(p: WeekFlowProps) {
  const { coach, failed, retry } = useCoach();
  if (!coach) return <Waiting failed={failed} retry={retry} onSkip={p.onToday} />;
  return <Flow {...p} coach={coach} />;
}
function Flow({ academyId, timezone, onBack, onToday, onPersonalise, onCard, onWhatsApp, onLibrary, deps, coach }: WeekFlowProps & { coach: Coach }) {
  const look = useLook(coach);
  const [at, setAt] = useState<'schedule' | 'review' | 'build' | 'ready'>('schedule');
  const [week, setWeek] = useState<Sitting[]>([]);
  const [facts, setFacts] = useState<PageFacts>({});
  const saving = useMemo(() => deps ?? liveSaveDeps(academyId, timezone), [deps, academyId, timezone]);
  const jobs: Jobs = {
    page: async () => { const mine = await ensurePage(look.subjectName, look.lib.themeText('page.about')); setFacts({ area: mine.values.area, age_group: mine.values.age_group }); },
    week: () => saveWeek(academyId, timezone, week, saving),
    plan: () => planReady(look),
  };
  if (at === 'review') return <ReviewScreen look={look} week={week} onBack={() => setAt('schedule')} onRemove={setWeek} onAdd={() => setAt('schedule')} onConfirm={() => setAt('build')} />;
  if (at === 'build') return <BuildScreen look={look} jobs={jobs} onReady={() => setAt('ready')} />;
  const none = () => undefined;
  if (at === 'ready') return <PageReadyScreen look={look} week={week} facts={facts} gender={coach.gender} onContinue={onPersonalise} onSkip={onToday} onCard={onCard ?? none} onWhatsApp={onWhatsApp ?? none} onLibrary={onLibrary ?? onPersonalise} />;
  return <ScheduleScreen look={look} academy={academyId} added={week} onBack={onBack} onLater={onToday}
    onRead={found => { setWeek(now => merge(now, found)); setAt('review'); }} onAdd={more => { setWeek(now => merge(now, more)); return true; }} onPreview={() => setAt('review')} />;
}
/** The next class has a plan when the subject's ready course loads and has lessons. */
export async function planReady(look: Pick<Look, 'subject'>): Promise<boolean> {
  const load = PACK_LOADERS[look.subject as keyof typeof PACK_LOADERS] ?? PACK_LOADERS.general;
  return (await load()).sessionTemplates.length > 0;
}

export type AddClassProps = { academyId: string; timezone: string; day: Day; /** Back to that day, with the class in it (V6-R-23). */ onAdded: (day: Day) => void; onCancel: () => void; deps?: SaveDeps };
export function AddClass(p: AddClassProps) {
  const { coach, failed, retry } = useCoach();
  if (!coach) return <Waiting failed={failed} retry={retry} onSkip={p.onCancel} />;
  return <Adding {...p} coach={coach} />;
}
function Adding({ academyId, timezone, day, onAdded, onCancel, deps, coach }: AddClassProps & { coach: Coach }) {
  const look = useLook(coach);
  const saving = useMemo(() => deps ?? liveSaveDeps(academyId, timezone), [deps, academyId, timezone]);
  const done = useRef(false);
  return <ScheduleScreen look={look} academy={academyId} addDay={day} added={[]} onBack={onCancel} onLater={onCancel} onRead={() => undefined} onPreview={() => undefined}
    onAdd={async week => {
      const result = await saveWeek(academyId, timezone, week, saving).catch(() => null);
      if (!result || result.failed) return false;
      if (!done.current) { done.current = true; onAdded(week.some(s => s.day === day) ? day : week[0].day); }
      return true;
    }} />;
}
