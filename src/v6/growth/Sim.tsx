// V6-SCR-43, route `sim`: two sliders, two sums. A what-if, never a forecast; nothing is saved or sent (V6-R-29).
import React, { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { formatINR } from '../../possibilities';
import { T, useRoom } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, Stats } from '../../ui/v6/parts';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useRead } from './notifRead';
import { FEE, STUDENTS, loadStart } from './records';
import { whatIf } from './slide';
import { Slider } from './Slider';
import { useWeek } from './schedule';

export function Sim() {
  const { t, c } = useLook(), room = useRoom(), { week, failed, reload } = useWeek(), { academy } = useAuth(), sees = appRole(academy) !== 'Coach';
  const start = useRead(`${academy?.id ?? ''}-${sees}`, () => loadStart(academy?.id ?? '', sees && !!academy), 'start').value; // the coach's own class size and fee, not V6's sample ones
  const [movedStudents, setStudents] = useState<number | null>(null), [movedFee, setFee] = useState<number | null>(null), students = movedStudents ?? start?.students ?? STUDENTS.min, fee = movedFee ?? start?.fee ?? FEE.min;
  const line = (words: string, value: string) => <Quiet>{words} <T size={13} weight={700} color={c.muted}>{value}</T></Quiet>;
  const sum = whatIf(week?.batches ?? 0, students, fee);
  return <Page title={t('sim.growth-simulator')} sub={t('common.explore-what-your-batches-could-look-like')}>
    {failed ? <ErrorCard onRetry={reload} /> : !week || !start ? <Loading /> : <>
      <Card>{line(t('sim.students-per-batch'), String(students))}
        <Slider label={t('sim.students-per-batch-2')} value={students} {...STUDENTS} spoken={String(students)} onChange={setStudents} />
        <View pointerEvents="none" style={{ height: 18 }} />{line(t('sim.monthly-fee'), formatINR(fee))}
        <Slider label={t('sim.monthly-fee-2')} value={fee} {...FEE} spoken={formatINR(fee)} onChange={setFee} /><View pointerEvents="none" style={{ height: 4.6 }} /></Card>
      {/* One third and two thirds of the line, as V6's three columns. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 11 }}><View style={[{ flexGrow: 1, flexBasis: 0 }, room]}><Stats top={0} items={[{ value: String(sum.potential), name: t('sim.potential-students') }]} /></View>
        <View style={[{ flexGrow: 2, flexBasis: 9 }, room]}><Stats top={0} items={[{ value: formatINR(sum.revenue), name: t('sim.illustrative-monthly-revenue') }]} /></View></View>
      <Quiet style={{ marginTop: 10 }}><View style={{ borderWidth: 1, borderColor: c.warn, borderRadius: 7, paddingVertical: 1, paddingHorizontal: 6, marginLeft: 5 }}><T size={10} weight={700} color={c.warn}>{t('sim.hypothetical')}</T></View> {t('sim.a-what-if-not-a-forecast-it-uses-only-the-nu')}</Quiet>
    </>}
  </Page>;
}
