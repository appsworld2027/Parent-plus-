// V6-SCR-41, route `glance`: sessions a month, hours a year and batches, from the real schedule.
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { DraftNotice } from '../classes/DraftNotice';
import { useCourse } from '../classes/lesson';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { WeekStats } from './Growth';
import { coachEntry } from '../coachType';
import { tipToday } from './ideas';
import { loadTipFacts } from './tipFacts';
import { useRead } from './notifRead';
import { loadSteady } from './records';
import { useWeek } from './schedule';
import { useCalm } from './useCalm';

export function Glance() {
  const own = useCalm(), { t } = useLook(), { go, tab } = useShell(), academy = useAuth().academy, user = useAuth().session?.user.id ?? '', owner = appRole(academy) === 'Owner', { week, failed, reload } = useWeek();
  const steady = useRead(academy?.id ?? '', async () => academy ? loadSteady(academy.id) : false, 'steady').value; // V6's praise, once the coach's classes bear it out; until then its card carries a tip of the coach's course or for their type
  const timezone = academy?.timezone ?? 'Asia/Kolkata', { pack } = useCourse(), about = useRead(`${academy?.id ?? ''}-${user}-${steady === false}`, async () => { const facts = academy && steady === false ? await loadTipFacts({ id: academy.id, timezone }, user, appRole(academy)) : null; return facts && { ...facts, entry: await coachEntry(facts.coachType) }; }, 'tip facts').value;
  const tip = steady === false && about ? tipToday(pack, about.entry, { coachId: user, date: localParts(new Date().toISOString(), timezone).date, stage: about.stage, coachType: about.coachType }) : null, said = steady ? t('glance.you-re-running-a-structured-consistent-coach') : tip && `⚡ ${tip.text}`;
  return <Page title={t('common.at-a-glance')} sub={t(own('glance.your-coaching-business'))}>
    {failed ? <ErrorCard onRetry={reload} /> : !week ? <Loading />
      : !week.sessions ? (week.single ? <EmptyCard icon="📊" title={t('glance.single-dates')} message={t('glance.single-dates-message')} action={t('common.back-to-today')} onPress={() => tab('today')} /> : owner ? <EmptyCard icon="📊" title={t('glance.nothing-yet')} message={t('glance.nothing-yet-message')} action={t('glance.add-my-schedule')} onPress={() => go('b_schedule')} />
        : <EmptyCard icon="📊" title={t('glance.nothing-yet')} message={t('glance.nothing-yet-staff')} action={t('common.back-to-today')} onPress={() => tab('today')} />) /* only the owner may plan classes */
        : <><WeekStats week={week} />{!!said && <Card top={14}><T>{said}</T></Card>}{!!tip?.course && <DraftNotice pack={pack} pull={11} />}<Quiet style={{ marginTop: 11 }}>{t('glance.numbers-come-from-your-real-schedule-session')}</Quiet></>}
  </Page>;
}
