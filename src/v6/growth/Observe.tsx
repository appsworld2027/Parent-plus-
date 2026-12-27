// V6-SCR-42, route `observe`: what the coach's own week shows. The months are counted on the calendar (V6-FIX-11).
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { useLook } from '../../ui/v6/look';
import { Card, ListRow, Mark } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { useWeek } from './schedule';

export function Observe() {
  const { t } = useLook(), { go, tab } = useShell(), owner = appRole(useAuth().academy) === 'Owner', { week, failed, reload } = useWeek();
  const rhythm = !week ? '' : week.rare ? t('observe.less-than-weekly') : week.sessions === 1 ? t('observe.one-session') : week.days === 1 ? t('observe.on-one-day', { sessions: week.sessions })
    : t('observe.sessions-sessions-a-week-across-daycount-day', { sessions: week.sessions, dayCount: week.days });
  return <Page title={t('observe.schedule-observations')} sub={t('observe.from-your-current-schedule')}>
    {failed ? <ErrorCard onRetry={reload} /> : !week ? <Loading />
      : !week.sessions ? (week.single ? <EmptyCard icon="🗓" title={t('glance.single-dates')} message={t('glance.single-dates-message')} action={t('common.back-to-today')} onPress={() => tab('today')} /> : owner ? <EmptyCard icon="🗓" title={t('observe.no-schedule-yet')} message={t('observe.no-schedule-message')} action={t('glance.add-my-schedule')} onPress={() => go('b_schedule')} />
        : <EmptyCard icon="🗓" title={t('observe.no-schedule-yet')} message={t('observe.no-schedule-staff')} action={t('common.back-to-today')} onPress={() => tab('today')} />) /* only the owner may plan classes */
        : <Card>
          <ListRow lead={<Mark>✓</Mark>} plain={rhythm} />
          <ListRow lead={<Mark>{week.backToBack ? '⏱' : '✓'}</Mark>} plain={week.backToBack ? t('observe.your-batches-run-back-to-back-consider-a-5-t') : t('observe.breathing-room')} />
          <ListRow last lead={<Mark>📅</Mark>} plain={t('observe.some-months-will-have-low-to-high-sessions-p', { low: week.low, high: week.high })} />
        </Card>}
  </Page>;
}
