// V6-SCR-41, route `glance`: sessions a month, hours a year and batches, from the real schedule.
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { WeekStats } from './Growth';
import { useRead } from './notifRead';
import { loadSteady } from './records';
import { useWeek } from './schedule';

export function Glance() {
  const { t } = useLook(), { go, tab } = useShell(), academy = useAuth().academy, owner = appRole(academy) === 'Owner', { week, failed, reload } = useWeek();
  const steady = useRead(academy?.id ?? '', async () => academy ? loadSteady(academy.id) : false, 'steady').value; // V6's praise, once the coach's classes bear it out
  return <Page title={t('common.at-a-glance')} sub={t('glance.your-coaching-business')}>
    {failed ? <ErrorCard onRetry={reload} /> : !week ? <Loading />
      : !week.sessions ? (owner ? <EmptyCard icon="📊" title={t('glance.nothing-yet')} message={t('glance.nothing-yet-message')} action={t('glance.add-my-schedule')} onPress={() => go('b_schedule')} />
        : <EmptyCard icon="📊" title={t('glance.nothing-yet')} message={t('glance.nothing-yet-staff')} action={t('common.back-to-today')} onPress={() => tab('today')} />) /* only the owner may plan classes */
        : <><WeekStats week={week} />{steady && <Card top={14}><T>{t('glance.you-re-running-a-structured-consistent-coach')}</T></Card>}<Quiet style={{ marginTop: 11 }}>{t('glance.numbers-come-from-your-real-schedule-session')}</Quiet></>}
  </Page>;
}
