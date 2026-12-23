// The line at the top of a V6 screen about the connection. V6's own sentence promises that changes sync later, so it shows only while something really waits.
import React from 'react';
import { View } from 'react-native';
import { useLook } from '../../ui/v6/look';
import { Banner, MessageCard } from '../../ui/v6/parts';
import { OfflineBanner } from '../../ui/v6/states';
import { useOnline } from '../../ui/useOnline';
import { problem } from '../classes/service';
import { useShell } from '../shell/context';
import { outbox } from './live';
import { useOutbox } from './useOutbox';

export function OutboxNotice() {
  const { t } = useLook(), online = useOnline(), { waiting, stuck, refused } = useOutbox(), shell = useShell();
  const no = refused.find(i => i.kind === 'attendance' && !(shell.route === 'attendance' && shell.params.session === i.key));
  return <>
    {waiting > 0 && (!online || stuck) ? <OfflineBanner /> : !online && <View testID="v6-offline"><Banner>{t('outbox.offline')}</Banner></View>}
    {no && <View testID="v6-refused"><MessageCard alert icon="⚠️" title={t('outbox.attendance-refused')} message={t(problem({ code: no.refused }))} action={t('outbox.open-attendance')} onPress={() => { void outbox.told(no.id); shell.go('attendance', { session: no.key }); }} /></View>}
  </>;
}
