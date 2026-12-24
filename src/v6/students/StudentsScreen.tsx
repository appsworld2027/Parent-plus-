// V6-SCR-25, route `students`: every child on the list with their class, and the way to add more. V6-R-25.
import React from 'react';
import { View } from 'react-native';
import { appRole } from '../../auth/role';
import { Btn, T } from '../../ui/v6/kit';
import { useEmptyLine } from '../coachType/useEmptyLine';
import { useLook } from '../../ui/v6/look';
import { Between, Card, Initial, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { TabScreen } from '../shell/Frame';
import { useShell } from '../shell/context';
import { Heading } from './Heading';
import { childrenOf, tellApart } from './model';
import { dayIn } from './service';
import { usePeople } from './usePeople';

export function StudentsScreen() {
  const { t } = useLook(), own = useEmptyLine('students'), { go } = useShell(), { role, timezone, people, failed, reload } = usePeople(), adds = appRole(role) === 'Owner';
  const kids = people && childrenOf(people.roster, dayIn(timezone)), shown = tellApart(people?.roster ?? { students: [], enrolments: [], batches: [] }, { today: dayIn(timezone), timezone }, t);
  return <TabScreen>
    <Heading sub={kids ? kids.length === 1 ? t('students.one-child') : t('students.students-children', { students: kids.length }) : undefined}>{t('common.students')}</Heading>
    {failed ? <ErrorCard onRetry={reload} /> : !kids ? <Loading />
      : !kids.length ? adds ? <EmptyCard icon="🙂" title={own?.title ?? t('students.picture-your-students-here')} message={own?.text ?? t('students.bring-your-existing-students')} action={t('addstudents.add-students')} onPress={() => go('addstudents')} />
        : <EmptyCard icon="🙂" title={t('addstudents.owner-adds')} message={t('addstudents.owner-adds-message')} />
      : <>
        {kids.map(k => <Card key={k.id} onPress={() => go('student', { student: k.id })}><Between>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexShrink: 1 }}><Initial name={k.name} size={42} />
            <View style={{ flexShrink: 1 }}><Title>{shown(k.id)}</Title><Quiet>{k.classes.map(c => c.name).join(' · ') || t('students.not-in-a-class-yet')}</Quiet></View></View>
          <T size={20}>›</T></Between></Card>)}
        {adds && <Btn kind="main" title={t('students.add-students')} onPress={() => go('addstudents')} style={{ marginTop: 21 }} />}
      </>}
  </TabScreen>;
}
