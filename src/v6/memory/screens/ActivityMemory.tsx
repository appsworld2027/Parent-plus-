// V6-SCR-57, route `actm` (V6.6-CHG-39): what the coach has learned about one activity, over all their classes. `activity`: its key (src/contracts/classReview.ts); `name`: its title; `session` and `batch`: the class it was opened from.
import React from 'react';
import { useTight } from '../../../ui/v6/dock';
import { Btn, Chip, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Chips, Label, Quiet, SectionTitle, Title } from '../../../ui/v6/parts';
import { ErrorCard, Loading } from '../../../ui/v6/states';
import { activitiesOf, buildsOf } from '../../classes/activities';
import { useCourse, useLesson } from '../../classes/lesson';
import { classFor } from '../../classes/model';
import { useClasses } from '../../classes/useClasses';
import { useShell } from '../../shell/context';
import { Page } from '../../shell/Frame';
import type { V6Screen } from '../../shell/lane';
import { MomentList, activityLine, actsOf, momentsOf, neededPracticeAt, useMemory, type Moment } from '..';
import { courseOfActivity, fromLibrary } from './model';
import { useOpenMoment, useZone } from './parts';

export const ActivityMemory: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), data = useClasses(), memory = useMemory(null), key = params.activity ?? '', at = data.rows ? classFor(data.rows, data.now, params.session) : null, lesson = useLesson(at, data.rows?.teach);
  const kept = memory.days ? actsOf(memory.days).find(a => a.key === key) : undefined, inLesson = activitiesOf(lesson.plan, lesson.pack).find(a => a.key === key), course = useCourse(courseOfActivity(key) ?? lesson.facts.course);
  const name = params.name || inLesson?.name || kept?.name || t('actm.activity'), title = name.charAt(0).toLocaleUpperCase() + name.slice(1);
  if (data.failed || memory.failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); memory.again(); }} /></Page>;
  if (!data.rows || !memory.days || (at && !lesson.ready && !lesson.failed)) return <Page title={title}><Loading /></Page>;
  const builds = inLesson ? buildsOf(lesson.plan) : fromLibrary(key, course.pack), moments = momentsOf(memory.days, n => n.activity?.key === key), hard = kept ? neededPracticeAt(kept, new Set(memory.children.filter(c => !c.left).map(c => c.id))) : [], may = data.rows.batches.some(b => !b.archived_at) && data.rows.students.some(s => !s.archived_at);
  return <Page title={title} sub={inLesson ? t('actm.minutes', { part: t(`today.part-${inLesson.kind}`), minutes: inLesson.minutes }) : t('actm.earlier-activity')}>
    {builds.length > 0 && <Card><Label>{t('actm.builds')}</Label><Chips>{builds.map(b => <Chip key={b} title={b} />)}</Chips></Card>}
    {kept && moments.length > 0 ? <>
      <Card><Label>{t(moments.every(m => m.note.mine) ? 'actm.learned' : 'actm.their-learned')}</Label><T style={{ marginTop: 6 }}>{activityLine(kept, t)}</T>{hard.length > 0 && <Quiet style={{ marginTop: 6 }}>{t('actm.needed-practice', { names: hard.join(', ') })}</Quiet>}</Card>
      <Kept list={moments} /></>
      : <Card><Title>{t('chist.no-moments-yet')}</Title><Quiet>{t('actm.no-moments-message')}</Quiet></Card>}
    {may && <Btn kind="main" title={t('actm.record-here')} onPress={() => shell.record({ activity: { key, name: title }, ...(at && params.session && { class: { sessionId: at.id, batchId: at.batchId } }) })} style={{ marginTop: moments.length ? 0 : 11 }} />}
  </Page>;
};
/** The space above the first day is 16 with the title's own under it, which is smaller where cards stand closer. */
function Kept({ list }: { list: readonly Moment[] }) { const { t } = useLook(), tight = useTight(), zone = useZone(), open = useOpenMoment(); return <><SectionTitle>{t('chist.moments')}</SectionTitle><MomentList who items={list} timeZone={zone} onOpen={open} top={tight ? 14 : 12} /></>; }
