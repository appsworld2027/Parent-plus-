// V6-SCR-15, route `today`: reads the coach's facts and wires every control to where V6 sends it.
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { useLook } from '../../ui/v6/look';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { TabScreen } from '../shell/Frame';
import { useShell } from '../shell/context';
import { endClass, sendAll } from './actions';
import { TodayBody } from './TodayBody';
import { useToday } from './useToday';

export function TodayScreen() {
  const auth = useAuth(), shell = useShell(), { t } = useLook();
  const academy = auth.academy, userId = auth.session?.user.id ?? '';
  const { view, rows, failed, reload } = useToday(academy?.id ?? null, userId, academy?.timezone ?? 'Asia/Kolkata');
  const [busy, setBusy] = useState(false), lock = useRef(false);
  const waiting = !!view?.updates.length;
  useEffect(() => { shell.setWaiting(waiting); }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps -- the bell follows what waits
  const once = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await work(); } finally { lock.current = false; setBusy(false); }
  };
  const approve = () => once(async () => {
    if (!academy || !rows) return;
    const r = await sendAll({ academyId: academy.id, drafts: rows.drafts, kids: rows.draftKids });
    if (r.ok) { reload(); shell.go('sent'); }
    else if ('review' in r) shell.go('review');
    else { shell.toast(r.message ?? t(r.partly ? 'today.partly-sent' : 'today.send-failed')); reload(); }
  });
  const end = (sessionId: string) => once(async () => {
    if (!(await endClass(sessionId)).ok) shell.toast(t('today.end-failed'));
    reload();
  });
  return <TabScreen>
    {failed ? <ErrorCard onRetry={reload} /> : !view ? <Loading />
      : <TodayBody view={view} userId={userId} runsClasses={appRole(academy) !== 'Coach'} busy={busy} go={shell.go} tab={shell.tab} onApprove={() => void approve()} onEnd={id => void end(id)} />}
  </TabScreen>;
}
