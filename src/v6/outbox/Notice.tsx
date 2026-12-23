// The line at the top of a V6 screen about the connection. V6's own sentence promises that changes sync later, so it shows only while something really waits,
// and never where a tap reaches a parent: that needs the coach, online.
import React from 'react';
import { View } from 'react-native';
import { useLook } from '../../ui/v6/look';
import { Banner, MessageCard } from '../../ui/v6/parts';
import { OfflineBanner } from '../../ui/v6/states';
import { useOnline } from '../../ui/useOnline';
import { problem } from '../classes/service';
import { useShell } from '../shell/context';
import type { RouteName } from '../shell/routes';
import { outbox } from './live';
import type { Item } from './outbox';
import type { StudentsData } from './students';
import { useOutbox } from './useOutbox';

const TO_PARENTS: readonly (RouteName | null)[] = ['review', 'cancel', 'fees', 'inbox'];
export function OutboxNotice() {
  const { t } = useLook(), online = useOnline(), { waiting, stuck, refused } = useOutbox(), shell = useShell(), away = !online || (waiting > 0 && stuck), parents = TO_PARENTS.includes(shell.route);
  // The screen that puts it right shows it itself; Prepare stays open after a save, so there the refusal is told too.
  const at = (i: Item) => (i.kind === 'students' ? shell.route === 'addstudents' : i.kind === 'attendance' && shell.route === 'attendance' && shell.params.session === i.key);
  const no = refused.find(i => !at(i));
  return <>
    {away && (waiting > 0 && !parents ? <OfflineBanner /> : <View testID="v6-offline"><Banner>{t(parents ? 'outbox.offline-parents' : 'outbox.offline')}</Banner></View>)}
    {no && <View testID="v6-refused"><Refused item={no} /></View>}
  </>;
}
function Refused({ item }: { item: Item }) {
  const { t } = useLook(), { go, route, params } = useShell(), here = route === 'prep' && params.session === item.key;
  const card = (title: string, message: string, action: string, onPress: () => void) => <MessageCard alert icon="⚠️" title={title} message={message} action={action} onPress={onPress} />;
  if (item.kind === 'plan') return card(t('outbox.plan-refused'), t('outbox.plan-refused-message'), t(here ? 'outbox.ok' : 'outbox.open-my-plan'), () => { void outbox.told(item.id); if (!here) go('prep', { session: item.key }); });
  if (item.kind === 'students') {
    const { kids, batch } = item.data as StudentsData;
    if (!kids.length) return card(t('addstudents.owner-adds'), t('addstudents.owner-adds-message'), t('outbox.ok'), () => { void outbox.drop(item.id); });
    return card(t('outbox.students-refused'), t('outbox.students-refused-message'), t('outbox.see-the-names'), () => go('addstudents', batch ? { batch } : {}));
  }
  return card(t('outbox.attendance-refused'), t(problem({ code: item.refused })), t('outbox.open-attendance'), () => { void outbox.told(item.id); go('attendance', { session: item.key }); });
}
