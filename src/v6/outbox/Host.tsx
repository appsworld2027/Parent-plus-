// Keeps the outbox going while a coach is signed in, and says when something kept earlier has been saved. Draws nothing.
import { useEffect } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { useFeedback } from '../../ui/ActionFeedback';
import { useLook } from '../../ui/v6/look';
import { outbox, startOutbox } from './live';

export function OutboxHost() {
  const userId = useAuth().session?.user.id, { show } = useFeedback(), { t } = useLook();
  useEffect(() => (userId ? startOutbox(userId) : undefined), [userId]);
  useEffect(() => outbox.onSent(i => { if (i.kind === 'attendance') show({ kind: 'success', title: '', message: t('attendance.saved'), source: 'v6', autoDismissMs: 2300 }); }), [t, show]);
  return null;
}
