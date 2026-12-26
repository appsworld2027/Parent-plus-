// V6-SCR-44, route `opps`: V6's three small steps, with what stands on them chosen for this coach (ideas.ts). A tap keeps the idea with the coach's saved ideas (coach_saved_items, only their own); "Saved" is said only when it was.
import React, { useRef } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { useLook } from '../../ui/v6/look';
import { LinkCard, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { DraftNotice } from '../classes/DraftNotice';
import { keepIdea, useCourse, useIdeaHistory } from '../classes/lesson';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { stepsFor, type GrowthStep } from './ideas';
import { useRead } from './notifRead';
import { NOT_KNOWN, loadRoom } from './records';
import { useWeek } from './schedule';
import { STEPS } from './steps';
import { useCalm } from './useCalm';

export function Opps() {
  const own = useCalm(), { t } = useLook(), { toast, go, tab } = useShell(), { academy, session } = useAuth(), user = session?.user.id ?? '', id = academy?.id ?? '', timezone = academy?.timezone ?? 'Asia/Kolkata', busy = useRef(false), owner = appRole(academy) === 'Owner';
  const { week, failed, reload } = useWeek(), room = useRead(id, async () => (id ? loadRoom(id, timezone) : NOT_KNOWN), 'room'), course = useCourse(), history = useIdeaHistory(user), date = localParts(new Date().toISOString(), timezone).date;
  const keep = async (step: string) => {
    if (busy.current) return; busy.current = true;
    try { toast(t(await keepIdea(step, date) ? 'opps.saved' : 'opps.not-saved')); } finally { busy.current = false; }
  };
  const line = (s: GrowthStep) => {
    if (s.idea) return `${s.idea.title}. ${s.idea.text}`; if (s.step === 'growth.weekend-batch') return t('opps.no-weekend-class');
    return s.places ? t(s.places === 1 ? 'opps.one-place-free' : 'opps.places-free', { places: s.places }) : t(STEPS.find(x => x.id === s.step)!.line);
  };
  // Without the course (it could not be fetched) V6's own line stands.
  const ready = week && room.value && history && (course.pack || course.failed), steps = ready ? stepsFor(course.pack, { coachId: user, date, weekdays: week.weekdays, room: room.value!, history }) : [];
  return <Page title={t(own('opps.expansion-opportunities'))} sub={t('opps.small-steps-that-fit-your-week')}>
    {failed ? <ErrorCard onRetry={reload} /> : week && !week.sessions ? (week.single ? <EmptyCard icon="🎯" title={t('glance.single-dates')} message={t('glance.single-dates-message')} action={t('common.back-to-today')} onPress={() => tab('today')} /> : owner ? <EmptyCard icon="🎯" title={t('observe.no-schedule-yet')} message={t('opps.no-schedule-message')} action={t('glance.add-my-schedule')} onPress={() => go('b_schedule')} />
      : <EmptyCard icon="🎯" title={t('observe.no-schedule-yet')} message={t('opps.no-schedule-staff')} action={t('common.back-to-today')} onPress={() => tab('today')} />) /* only the owner may plan classes */
      : !ready ? <Loading /> : <>
        {steps.map(s => <LinkCard key={s.step} title={t(STEPS.find(x => x.id === s.step)!.head)} sub={line(s)} onPress={() => { void keep(s.id); }} />)}
        {steps.some(s => !!s.idea) && <DraftNotice pack={course.pack} pull={11} />}
        <Quiet style={{ marginTop: 11 }}>{t('opps.suggestions-never-promises')}</Quiet>
      </>}
  </Page>;
}
