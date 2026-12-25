// V6-XSC-10 The assistant's attendance, their only screen. An assistant has no academy, so it stands outside the shell: no bottom bar, no menu.
// Looks only: src/staff owns every rule. Attendance follows V6-SCR-24 and shows what an assistant saw before: no room, fee, contact or note.
import React, { useEffect, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { flagFor } from '../../safety/flags';
import { DEFAULT_ZONE, MARKS, isSaved, type Access, type Mark } from '../../staff/rules';
import type { AssistantAttendanceState } from '../../staff/AssistantAttendance';
import { Btn, Stage, T, Tap, TitleBar, useBottomSpace } from '../../ui/v6/kit';
import { v6Date, v6Moment } from '../../ui/v6/dates';
import { TextSize, useLook } from '../../ui/v6/look';
import { ScreenName } from '../../ui/v6/place';
import { Banner, Between, Card, Initial, ListRow, Quiet, SectionTitle, Title } from '../../ui/v6/parts';
import { Loading } from '../../ui/v6/states';
import { Toast } from '../../ui/v6/Toast';

/** Present and Absent are the coach's Attendance words; the other two follow them. */
const WORDS = { present: 'attendance.present', late: 'assistant.late', absent: 'attendance.absent', excused: 'assistant.excused' } as const satisfies Record<Mark, string>;
/** The Attendance chip, with the child's name for a screen reader. */
function MarkChip({ name, mark, on, onPress }: { name: string; mark: Mark; on: boolean; onPress: () => void }) {
  const { c, t } = useLook(), words = t(WORDS[mark]);
  return <Tap accessibilityRole="radio" accessibilityLabel={`${name} ${words}`} aria-checked={on} reach={{ top: 6.5, right: 2, bottom: 6.5, left: 2 }} onPress={onPress}
    style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip }}><T size={12.5} weight={600} color={on ? c.onAccent : c.ink}>{words}</T></Tap>;
}
export function AssistantScreen({ access, a, footer }: { access: Access; a: AssistantAttendanceState; footer?: React.ReactNode }) {
  const { c, t } = useLook(), bottom = useBottomSpace(), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null), { roster, error, notice } = a, zone = access.timezone ?? DEFAULT_ZONE;
  // The list and a class are two places on one screen (QA-DEF-13322): the class says its own name when it opens.
  const shown = roster && a.classes?.find(k => k.id === roster.id), place = shown ? `${shown.batch_name}, ${v6Moment(shown.starts_at, zone)}` : access.academy_name;
  // What happened is said at the top; the buttons are under the children.
  useEffect(() => { scroll.current?.scrollTo?.({ y: 0, animated: false }); }, [roster?.id, error, notice]);
  const warn = (text: string) => <View accessibilityRole="alert"><Banner>{text}</Banner></View>;
  const flagged = (id: string) => a.safety.status === 'ready' && flagFor(a.safety.flags, id) === 'flagged' && <T accessibilityLabel={t('assistant.has-a-safety-note')} size={12.5} weight={600} color={c.warn}>{t('assistant.safety-note')}</T>;
  const back = (disabled = false) => <Btn title={t('assistant.back-to-classes')} disabled={disabled} onPress={a.back} style={{ marginTop: 10 }} />;
  return <Stage testID="v6-assistant" glow={c.glow} base={c.base}><TitleBar title={access.academy_name} /><ScreenName name={place} />
    <ScrollView ref={scroll} testID="v6-body" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 22 + bottom }}><TextSize>
      <Quiet>{t('assistant.scope', { batches: access.batches.map(b => b.name).join(', ') || t('assistant.no-batches'), date: v6Date(access.expires_at, { timeZone: access.timezone ?? DEFAULT_ZONE }) })}</Quiet>
      {!!notice && <Banner tone="good">{notice}</Banner>}
      {!!error && warn(error)}
      {roster && isSaved(roster) ? <>
        <SectionTitle>{t('assistant.already-saved')}</SectionTitle>
        {a.safety.status === 'failed' && warn(t('assistant.safety-flags-failed'))}
        {roster.students.map(s => <ListRow key={s.id} lead={<Initial name={s.name} />} title={s.name} right={<View style={{ flexDirection: 'row', gap: 12 }}>{flagged(s.id)}<Quiet>{t(s.mark ? WORDS[s.mark] : 'assistant.not-marked')}</Quiet></View>} />)}
        {back()}
      </> : roster ? <>
        <SectionTitle>{t('assistant.mark-each-student')}</SectionTitle>
        {a.safety.status === 'failed' && warn(t('assistant.safety-flags-failed'))}
        {roster.status === 'cancelled' && <Banner>{t('assistant.class-cancelled')}</Banner>}
        {!roster.students.length && <Quiet>{t('assistant.no-students')}</Quiet>}
        {roster.students.map(s => <View key={s.id} style={{ paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
          <ListRow last lead={<Initial name={s.name} />} title={s.name} right={flagged(s.id)} />
          <View role="radiogroup" accessibilityLabel={s.name} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 4, rowGap: 13 }}>{MARKS.map(m => <MarkChip key={m} name={s.name} mark={m} on={a.marks[s.id] === m} onPress={() => a.mark(s.id, m)} />)}</View>
        </View>)}
        <Btn title={t('assistant.mark-everyone-present')} disabled={a.busy || !roster.students.length} onPress={a.everyonePresent} style={{ marginTop: 14 }} />
        <Btn kind="main" title={t('assistant.save-attendance')} disabled={a.busy || !roster.students.length || roster.status === 'cancelled'} onPress={() => { void a.save(); }} style={{ marginTop: 10 }} />
        {back(a.busy)}
      </> : a.failed ? <>{warn(t('assistant.classes-failed'))}<Btn title={t('shell.try-again')} onPress={a.retry} /></>
        : a.classes === null ? <><Quiet style={{ marginTop: 11 }}>{t('assistant.loading-your-classes')}</Quiet><Loading /></>
        : !a.classes.length ? <Card><Quiet center>{t('assistant.no-classes')}</Quiet></Card>
        : a.classes.map(k => { const title = t('assistant.open-class', { batch: k.batch_name }), when = v6Moment(k.starts_at, zone); // one that is cancelled is quieter, as before
          return <Card key={k.id} label={`${title} ${when}`} onPress={() => { void a.open(k.id); }} style={a.busy && { opacity: 0.4 }}><Between><View style={{ flexShrink: 1 }}><Title color={k.status === 'cancelled' ? c.muted : c.ink}>{title}</Title><Quiet>{when}</Quiet></View><T>›</T></Between></Card>; })}
      {!!footer && <View style={{ marginTop: 12 }}>{footer}</View>}
    </TextSize></ScrollView>
    <Toast />
  </Stage>;
}
