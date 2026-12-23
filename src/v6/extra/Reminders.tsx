// V6-XSC-43 Reminders, opened from Settings. The choices, where they are kept and when they are sent are the earlier screen's (useReminders); only the look is V6's.
import React from 'react';
import { View } from 'react-native';
import type { AppTextKey } from '../../library';
import { useReminders } from '../../space/mount/RemindersMount';
import { ErrorText, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { CardTitle } from './parts';

const ROWS = [['beforeClass', 'reminders.before-class', 'reminders.before-class-hint'], ['endOfDay', 'reminders.end-of-day', 'reminders.end-of-day-hint'], ['holiday', 'reminders.holiday', 'reminders.holiday-hint']] as const satisfies readonly (readonly [string, AppTextKey, AppTextKey])[];
export function Reminders(props: Parameters<typeof useReminders>[0]) {
  const { t, c } = useLook(), r = useReminders(props);
  if (!r) return null;
  return <Card>
    <CardTitle>{t('reminders.title')}</CardTitle>
    <Quiet style={{ marginTop: 4, marginBottom: 4 }}>{t('reminders.about')}</Quiet>
    {ROWS.map(([key, name, hint], i) => { const on = r.on[key];
      return <Tap key={key} reach={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityRole="switch" accessibilityLabel={t(name)} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => { void r.toggle(key); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 12, borderBottomWidth: i === ROWS.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
        <View style={{ flex: 1 }}><T weight={700}>{t(name)}</T><Quiet>{t(hint)}</Quiet></View><T weight={700} color={on ? c.accent : c.muted}>{t(on ? 'reminders.on' : 'reminders.off')}</T></Tap>; })}
    {!!r.error && <ErrorText message={r.error} style={{ marginTop: 8 }} />}
    {!!r.note && <Quiet style={{ marginTop: 8 }}>{r.note}</Quiet>}
  </Card>;
}
