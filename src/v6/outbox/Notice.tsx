// The line at the top of a V6 screen about the connection. V6's own sentence promises that changes sync later, so it shows only while something really waits,
// and only where it outlives the page: on the production website it says to keep the page open instead (README.md).
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { useLook } from '../../ui/v6/look';
import { Banner, MessageCard } from '../../ui/v6/parts';
import { OfflineBanner } from '../../ui/v6/states';
import { useOnline } from '../../ui/useOnline';
import { problem } from '../classes/service';
import { useShell } from '../shell/context';
import { perTab } from './live';
import { useOutbox } from './useOutbox';

export function OutboxNotice() {
  const { t } = useLook(), online = useOnline(), { waiting, stuck, refused } = useOutbox(), shell = useShell();
  // Only for the academy that is open: another one's class cannot be shown here. It counts as told when that class has opened (AttendanceScreen), not on the tap.
  const academy = useAuth().academy?.id, no = refused.find(i => i.kind === 'attendance' && i.academy === academy && !(shell.route === 'attendance' && shell.params.session === i.key)), waits = waiting > 0 && (!online || stuck);
  return <>
    {waits && !perTab ? <OfflineBanner /> : (waits || !online) && <View testID="v6-offline"><Banner>{t(waits ? 'outbox.offline-open' : 'outbox.offline')}</Banner></View>}
    {no && <View testID="v6-refused"><MessageCard alert icon="⚠️" title={t('outbox.attendance-refused')} message={t(problem({ code: no.refused }))} action={t('outbox.open-attendance')} onPress={() => shell.go('attendance', { session: no.key })} /></View>}
  </>;
}
