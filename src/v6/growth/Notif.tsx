// V6-SCR-50 Notifications, route `notif`: what waits, or "All caught up". An owner also sees an urgent support case here: V6 has no other place for it (05-DECISIONS ruling 3).
import React, { useEffect } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { useLook } from '../../ui/v6/look';
import { Card, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { markOwnerNoticeRead } from '../../today/ownerNotices';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { useRead } from './notifRead';
import { anythingWaits, loadWaiting } from './notifWaiting';

export function Notif() {
  const { t } = useLook(), shell = useShell(), { academy } = useAuth();
  const { value: w, failed, stale, reload } = useRead(academy?.id ?? '', async () => academy ? loadWaiting(academy.id, appRole(academy) === 'Owner') : { updates: 0, enquiries: 0, joins: 0, urgent: [] });
  const waits = w ? anythingWaits(w) : null;
  useEffect(() => { if (waits !== null) shell.setWaiting(waits); }, [waits]); // eslint-disable-line react-hooks/exhaustive-deps -- the bell follows what waits
  const row = (key: string, words: string, onPress: () => void) => <Card key={key} onPress={onPress}><Title>{words}</Title></Card>;
  return <Page title={t('common.notifications')}>
    {failed || (stale && !waits) ? <ErrorCard onRetry={reload} /> : !w ? <Loading /> : waits ? <>
      {w.urgent.map(n => row(n.id, t('notif.urgent-case', { reference: n.reference }), () => { void markOwnerNoticeRead(undefined, n.id); shell.go('settings', { part: 'support' }); }))}
      {w.updates > 0 && row('updates', w.updates === 1 ? t('notif.one-update-needs-approval') : t('notif.count-updates-need-approval', { count: w.updates }), () => shell.go('review'))}
      {w.enquiries > 0 && row('enquiries', t('notif.new-enquiry-from-your-page'), () => shell.go('inbox'))}
      {w.joins > 0 && row('joins', w.joins === 1 ? t('notif.one-coach-asks-to-join') : t('notif.count-coaches-ask-to-join', { count: w.joins }), () => shell.go('academy'))}
    </> : <EmptyCard icon="🔔" title={t('notif.all-caught-up')} message={t('notif.nothing-needs-you-right-now')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} />}
  </Page>;
}
