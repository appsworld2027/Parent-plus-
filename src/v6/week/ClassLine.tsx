// One class on Your week and under "Added so far": V6's own row, whose second line is half a point smaller than a list row's.
import React from 'react';
import { View } from 'react-native';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { dayText } from './text';
import type { Day } from './week';

/** "Same time as Clay on Mon, Wed" (V6.4 CHG-03, V6-R-59). */
export function SameTime({ classes }: { classes: { name: string; days: Day[] }[] }) {
  const { lib, t, c } = useLook(); if (!classes.length) return null;
  return <T size={12.5} color={c.warn}>{t('b_review.same-time', { classes: classes.map(x => t('b_review.name-on-days', { name: x.name, days: x.days.map(d => dayText(lib, d)).join(', ') })).join('; ') })}</T>;
}
/** V6-ACT-27, on Your week and under "Added so far" (V6.5 CHG-29). */
export function Remove({ name, onPress }: { name: string; onPress: () => void }) { const { t } = useLook(); return <Btn small kind="ghost" title={t('b_review.remove')} label={`${t('b_review.remove')} ${name}`} onPress={onPress} />; }
export function ClassLine({ name, when, same = [], side }: { name: string; when: string; same?: { name: string; days: Day[] }[]; side?: React.ReactNode }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: c.line }}>
    <View style={{ flex: 1 }}><T weight={700}>{name}</T><T size={12.5} color={c.muted}>{when}</T><SameTime classes={same} /></View>{side && <View>{side}</View>}
  </View>;
}
