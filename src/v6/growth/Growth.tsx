// V6-SCR-40, route `growth`: the coach's numbers and the ways to grow.
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { Card, Label, LinkCard, Stats } from '../../ui/v6/parts';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { useWeek, type Week } from './schedule';

export function WeekStats({ week, top }: { week: Week; top?: number }) {
  const { t } = useLook();
  return <Stats top={top} items={[{ value: String(week.perMonth), name: t('common.sessions-month') }, { value: String(week.hoursYear), name: t('common.hours-year') }, { value: String(week.batches), name: t('common.batches') }]} />;
}
export function Growth() {
  const { t } = useLook(), { go } = useShell(), { week, failed, reload } = useWeek();
  return <Page title={t('common.growth')} sub={t('common.expand-your-classes')}>
    {failed ? <ErrorCard part onRetry={reload} /> : !week ? <Loading /> : <Card onPress={() => go('glance')}><Label>{t('growth.at-a-glance')}</Label><WeekStats week={week} /></Card>}
    {(failed || !!week) && <>
      <LinkCard arrow={null} title={t('growth.smart-schedule-observations')} sub={t('growth.quick-insights-from-your-current-schedule')} onPress={() => go('observe')} />
      <LinkCard arrow={null} title={t('growth.business-growth-simulator')} sub={t('common.explore-what-your-batches-could-look-like')} onPress={() => go('sim')} />
      <LinkCard arrow={null} title={t('growth.business-expansion-opportunities')} sub={t(week?.weekdays.some(d => d === 0 || d === 6) ? 'growth.short-workshop-trial-session' : 'growth.weekend-batch-short-workshop-trial-session')} onPress={() => go('opps')} />
      <LinkCard arrow={null} title={t('common.marketing-kit')} sub={t('growth.page-card-qr-whatsapp-brochure-poster')} onPress={() => go('kit')} />
    </>}
  </Page>;
}
