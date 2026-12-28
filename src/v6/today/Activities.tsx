// "Today's activities" while a class runs (V6.6-CHG-43; the prototype's `actLive`): a tick for what was done, what was said about it last time, and a record button on each line.
import React from 'react';
import { View } from 'react-native';
import type { AppTextKey } from '../../library';
import { Icon } from '../../ui/v6/icons';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Between, Card, Label } from '../../ui/v6/parts';
import type { ClassActivity } from '../classes/activities';

type Props = { activities: readonly ClassActivity[]; done: ReadonlySet<string>; /** What was said about it the last time, in a few words. */ lastTime: (a: ClassActivity) => string | null;
  onPlan: () => void; onDone: (a: ClassActivity, done: boolean) => void; onOpen: (a: ClassActivity) => void; onRecord: (a: ClassActivity) => void };
export function Activities({ activities, done, lastTime, onPlan, onDone, onOpen, onRecord }: Props) {
  const { t, c } = useLook();
  return <Card>
    <Tap reach={{ top: 13, right: 4, bottom: 6, left: 4 }} accessibilityLabel={t('today.activities-open-plan')} onPress={onPlan}><Between><Label>{t('today.activities')}</Label><T>›</T></Between></Tap>
    {activities.map((a, i) => { const on = done.has(a.key), last = lastTime(a);
      return <View key={a.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, paddingBottom: i === activities.length - 1 ? 0 : 10, borderBottomWidth: i === activities.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
        <Tap reach={{ top: 9, right: 6, bottom: 9, left: 9 }} role="checkbox" aria-checked={on} accessibilityLabel={t('today.we-did', { activity: a.name })} onPress={() => onDone(a, !on)}
          style={{ width: 26, height: 26, marginVertical: 1, borderRadius: 9, borderWidth: 1.5, borderColor: on ? c.good : c.muted, backgroundColor: on ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <T size={14} weight={800} color={c.onGood}>✓</T>}</Tap>
        <Tap reach={{ top: 4, right: 0, bottom: 4, left: 0 }} onPress={() => onOpen(a)} style={{ flex: 1, minWidth: 0 }}>
          <T size={14.5} weight={700} line={1.3}>{a.name}</T><T size={12} line={1.35} color={c.muted}>{t('today.activity-line', { part: t(`today.part-${a.kind}` as AppTextKey), minutes: a.minutes })}</T>
          {!!last && <T size={12} line={1.35} color={c.said}>{t('today.last-time', { words: last })}</T>}</Tap>
        <Tap reach={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityLabel={t('today.record-in', { activity: a.name })} onPress={() => onRecord(a)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 44, paddingHorizontal: 9, borderRadius: 15, backgroundColor: c.recordBack }}>
          <Icon name="cam" size={18} stroke={2} color={c.recordInk} /><View style={{ width: 1, height: 16, opacity: 0.27, backgroundColor: c.recordInk }} /><Icon name="mic" size={18} stroke={2} color={c.recordInk} /></Tap>
      </View>; })}
  </Card>;
}
