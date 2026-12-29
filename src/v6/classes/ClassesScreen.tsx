// V6-SCR-21 Classes and V6-SCR-23 Change a class. V6-R-20 to 23; OD-6: a tap chooses the class, its arrow opens it.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Btn, T } from '../../ui/v6/kit';
import { useEmptyLine } from '../coachType/useEmptyLine';
import { useLook } from '../../ui/v6/look';
import { useTight } from '../../ui/v6/dock';
import { Card, Days, Label, Quiet, ScreenTitle, Space, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { Page, TabScreen } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { v6Date } from '../../ui/v6/dates';
import { dayText } from '../week/text';
import { WaitingWeek } from '../week/WaitingWeek';
import { DayActions, useSheets } from './DayActions';
import { weekOf, type OneClass, type Week, type WeekDay } from './model';
import { useClasses, usePick, type Classes } from './useClasses';

/** The chosen day of this week (today until one is chosen) and the class chosen on it. */
function chosen(week: Week, pick: { date: string; id: string }): { day: WeekDay; one: OneClass | null } {
  const day = week.days.find(d => d.date === pick.date) ?? week.days.find(d => d.id === week.today)!;
  return { day, one: day.classes.find(c => c.id === pick.id) ?? null };
}
/** V6-R-23: after adding, Back lands on this same day. */
function useAdd() { const shell = useShell(); return (day: WeekDay) => shell.go('b_schedule', { day: day.id }); }

function usePlace() {
  const { t } = useLook();
  return (c: OneClass) => { const n = c.students.length, many = t(n === 1 ? 'classes.one-student' : 'classes.students', { students: n }); return c.place ? (n === 1 ? `${c.place} · ${many}` : t('classes.area-students-students', { area: c.place, students: n })) : many; };
}
function ClassCard({ c, on, dated, first, onPick, onOpen }: { /** Under the days. */ first: boolean; c: OneClass; on: boolean; dated: boolean; onPick: () => void; onOpen: () => void }) {
  const { t, lib } = useLook(), tight = useTight(), place = usePlace()(c), hours = `${dated ? `${v6Date(c.date, { year: false })} · ` : ''}${c.hours}${c.cancelled ? ` · ${t('classes.is-cancelled')}` : ''}`;
  return <View style={{ marginTop: tight ? first ? 8 : 7 : 11 /* the days above keep their 8 */ }}>
    <Card top={0} next={on} aria-pressed={on} onPress={onPick} label={`${hours}, ${c.name}, ${place}`} style={c.cancelled && { opacity: 0.6 }}><View style={{ paddingRight: 22 }}><Label>{hours}</Label><Title style={{ marginTop: 3 }}>{c.name}</Title><Quiet>{place}</Quiet></View></Card>
    <Pressable accessibilityRole="button" accessibilityLabel={t('classes.open-name', { name: c.name })} onPress={onOpen} style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 52, paddingRight: 16, alignItems: 'flex-end', justifyContent: 'center' }}><T size={22}>›</T></Pressable>
  </View>;
}

/** V6 reaches Change a class by a direct link only: the app's address with ?v6change, answered once when Classes opens. */
function takeChangeLink(): boolean {
  if (Platform.OS !== 'web' || typeof location === 'undefined' || !new URLSearchParams(location.search).has('v6change')) return false;
  history.replaceState(null, '', location.pathname); return true;
}
export const ClassesScreen: V6Screen = ({ params }) => {
  const data = useClasses(), own = useEmptyLine('classes'), auth = useAuth(), admin = appRole(auth.academy) === 'Admin', { t, lib } = useLook(), shell = useShell(), [kept, setPick] = usePick(data), add = useAdd(), [asked, setAsked] = useState(params.day ?? ''), [openedOn] = useState(data.today), sheets = useSheets(data), sheetOn = sheets.on;
  // Left open overnight: today again, unless a sheet with the coach's words is open.
  const old = (day: string) => day !== data.today && !sheetOn, pick = old(kept.on) ? { date: '', id: '' } : kept;
  useEffect(() => { if (takeChangeLink()) shell.go('cancel'); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, when Classes opens
  if (data.failed) return <TabScreen><ErrorCard onRetry={data.reload} /></TabScreen>;
  if (!data.rows) return <TabScreen><Loading /></TabScreen>;
  const week = weekOf(data.rows, data.now, sheetOn || data.today), { day, one } = chosen(week, asked && !old(openedOn) ? { date: week.days.find(d => d.id === asked)?.date ?? '', id: '' } : pick), n = week.sessions, any = data.rows.batches.some(b => !b.archived_at);
  const choose = (date: string, id = '') => { setAsked(''); setPick(date, id); };
  return <TabScreen>
    <ScreenTitle sub={n === 1 ? t('classes.this-week-one-session') : t('classes.this-week-sessions-sessions', { sessions: n })}>{t('common.classes')}</ScreenTitle>
    <Days value={day.id} onChange={id => choose(week.days.find(d => d.id === id)!.date)} items={week.days.map(d => ({ id: d.id, name: dayText(lib, d.id), date: d.number, busy: d.classes.some(c => !c.cancelled), label: `${dayText(lib, d.id)} ${d.number}, ${t(d.classes.length === 1 ? 'classes.one-class' : 'classes.count-classes', { classes: d.classes.length })}` }))} />
    {data.manages && <WaitingWeek user={auth.session?.user.id ?? ''} />}
    {!any ? <EmptyCard title={(data.manages && own?.title) || t('b_review.no-classes-yet')} message={(data.manages && own?.text) || t(data.manages ? 'classes.your-week-appears-here' : admin ? 'a_assigned.owner-adds' : 'a_assigned.none-yet')} action={data.manages ? t('shell.add-my-schedule') : undefined} onPress={() => shell.go('b_schedule')} />
      : day.classes.length ? <>
        {day.classes.map((c, i) => <ClassCard key={c.id} first={!i} c={c} on={c.id === one?.id} dated={day.nextWeek} onPick={() => choose(day.date, c.id === one?.id ? '' : c.id)} onOpen={() => { setPick(day.date, one?.id === c.id ? c.id : ''); shell.go('class', { session: c.id }); }} />)}
        {one ? <><DayActions key={one.id} c={one} data={data} onOpen={sheets.open} /><Space high={11} /></> : data.teaches && <Quiet center style={{ marginTop: 12 }}>{t(data.manages ? 'classes.tap-a-class-to-give-feedback-message-familie' : 'classes.tap-a-class-coach')}</Quiet>}</>
      : <Card><Label>{dayText(lib, day.id)}</Label><Title style={{ marginVertical: 3 }}>{t('classes.no-class-on-day', { day: dayText(lib, day.id) })}</Title>{(data.manages || admin) && <Quiet>{data.manages ? lib.toneText('day.empty') : t('a_assigned.owner-adds')}</Quiet>}{/* V6 asks "Want to teach on this day?": only of who may add a class (QA-DEF-13318) */}
        {data.manages && <><View style={{ height: 10 }} /><Btn small kind="main" title={t('b_review.add-a-class')} onPress={() => { choose(day.date); add(day); }} /></>}</Card>}
    {sheets.sheet}
  </TabScreen>;
};

/** Reached by a direct link only: the same actions, or what to do first. */
export const ChangeScreen: V6Screen = () => { const data = useClasses(), sheets = useSheets(data); return <><Change data={data} onOpen={sheets.open} />{sheets.sheet}</>; };
function Change({ data, onOpen }: { data: Classes; onOpen: ReturnType<typeof useSheets>['open'] }) {
  const { t, lib } = useLook(), [pick] = usePick(data), add = useAdd();
  if (data.failed || !data.rows) return <Page title={t('cancel.select-a-class')}>{data.failed ? <ErrorCard onRetry={data.reload} /> : <Loading />}</Page>;
  const { day, one } = chosen(weekOf(data.rows, data.now), pick), name = dayText(lib, day.id);
  if (one) return <Page title={t('cancel.change-day-s-class', { day: name })} sub={t('cancel.parents-hear-only-after')}><DayActions c={one} data={data} onOpen={onOpen} /></Page>;
  if (day.classes.length) return <Page title={t('cancel.select-a-class')} sub={t('cancel.choose-which-class-to-change')}><Card><Quiet>{t('cancel.pick-a-specific-class-on-day-in-classes-firs', { day: name })}</Quiet></Card></Page>;
  return <Page title={t('classes.no-class-on-day', { day: name })} sub={t('cancel.nothing-to-cancel-or-move')}><Card><Quiet>{t('cancel.there-is-no-class-on', { day: name })}</Quiet>{data.manages && <><View style={{ height: 10 }} /><Btn small kind="main" title={t('b_review.add-a-class')} onPress={() => add(day)} /></>}</Card></Page>;
}
