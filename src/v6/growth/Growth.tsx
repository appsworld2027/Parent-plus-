// V6-SCR-40, route `growth`: the coach's numbers and the ways to grow.
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { useLook } from '../../ui/v6/look';
import { Card, Label, LinkCard, Quiet, Stats, Title } from '../../ui/v6/parts';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { useIdeaHistory } from '../classes/lesson';
import { doorIdea, hasDoorIdea, wordsNow, type GrowthDoor } from '../coachType';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { useWeek, type Week } from './schedule';

export function WeekStats({ week, top }: { week: Week; top?: number }) {
  const { t } = useLook();
  return <Stats top={top} items={[{ value: String(week.perMonth), name: t('common.sessions-month') }, { value: String(week.hoursYear), name: t('common.hours-year') }, { value: String(week.batches), name: t('common.batches') }]} />;
}
const WAIT_MS = 1000;
export function Growth() {
  const { t } = useLook(), { go } = useShell(), { week, failed, reload } = useWeek(), { academy, session } = useAuth(), user = session?.user.id ?? '';
  // The day's growth idea for this type of coach stands under the door it is about, in place of V6's line there. It is settled once, when the screen opens: a short wait for what the coach put aside, then V6's words, which stay.
  const [entry] = useState(() => wordsNow(user, academy?.id ?? '')), history = useIdeaHistory(user), [idea, setIdea] = useState<ReturnType<typeof doorIdea> | undefined>(undefined), open = failed || (!!week && idea !== undefined), says = !!(week?.sessions || week?.single) && hasDoorIdea(entry);
  useEffect(() => {
    if (idea !== undefined || (!week && !failed)) return;
    if (!week || !says) return setIdea(null);
    if (history) return setIdea(doorIdea(entry, { coachId: user, date: localParts(new Date().toISOString(), academy?.timezone ?? 'Asia/Kolkata').date, history }));
    const late = setTimeout(() => setIdea(null), WAIT_MS); return () => clearTimeout(late);
  }, [idea, week, failed, says, history, entry, user, academy?.timezone]);
  const under = (door: GrowthDoor, own: string) => (idea?.door === door ? idea.text : own);
  return <Page title={t('common.growth')} sub={t('common.expand-your-classes')}>
    {failed ? <ErrorCard part onRetry={reload} /> : !week || !open ? <Loading /> : <Card onPress={() => go('glance')}><Label>{t('growth.at-a-glance')}</Label>{week.sessions ? <WeekStats week={week} /> : <><Title>{t(week.single ? 'glance.single-dates' : 'glance.nothing-yet')}</Title><Quiet>{t(week.single ? 'glance.single-dates-message' : appRole(academy) === 'Owner' ? 'glance.nothing-yet-message' : 'glance.nothing-yet-staff')}</Quiet></>}</Card>}
    {open && <>
      <LinkCard arrow={null} title={t('growth.smart-schedule-observations')} sub={under('observe', t('growth.quick-insights-from-your-current-schedule'))} onPress={() => go('observe')} />
      <LinkCard arrow={null} title={t('growth.business-growth-simulator')} sub={under('sim', t('common.explore-what-your-batches-could-look-like'))} onPress={() => go('sim')} />
      <LinkCard arrow={null} title={t('growth.business-expansion-opportunities')} sub={under('opps', t(week?.weekdays.some(d => d === 0 || d === 6) ? 'growth.short-workshop-trial-session' : 'growth.weekend-batch-short-workshop-trial-session'))} onPress={() => go('opps')} />
      <LinkCard arrow={null} title={t('common.marketing-kit')} sub={under('kit', t('growth.page-card-qr-whatsapp-brochure-poster'))} onPress={() => go('kit')} />
    </>}
  </Page>;
}
