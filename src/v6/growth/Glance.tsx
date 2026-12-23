// V6-SCR-41, route `glance`: sessions a month, hours a year and batches, from the real schedule.
import React from 'react';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { WeekStats } from './Growth';
import { useWeek } from './schedule';

export function Glance() {
  const { t } = useLook(), { go } = useShell(), { week, failed, reload } = useWeek();
  return <Page title={t('common.at-a-glance')} sub={t('glance.your-coaching-business')}>
    {failed ? <ErrorCard onRetry={reload} /> : !week ? <Loading />
      : !week.sessions ? <EmptyCard icon="📊" title={t('glance.nothing-yet')} message={t('glance.nothing-yet-message')} action={t('glance.add-my-schedule')} onPress={() => go('b_schedule')} />
        : <><WeekStats week={week} /><Card top={14}><T>{t('glance.you-re-running-a-structured-consistent-coach')}</T></Card><Quiet style={{ marginTop: 11 }}>{t('glance.numbers-come-from-your-real-schedule-session')}</Quiet></>}
  </Page>;
}
