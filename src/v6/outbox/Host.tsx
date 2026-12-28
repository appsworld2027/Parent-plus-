// Keeps the outbox going while a coach is signed in, and says when something kept earlier has been saved. Draws nothing.
import { useEffect } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { useFeedback } from '../../ui/ActionFeedback';
import { useLook } from '../../ui/v6/look';
import { outbox, startOutbox } from './live';
import type { StudentsData } from './students';

export function OutboxHost() {
  const userId = useAuth().session?.user.id, { show } = useFeedback(), { t } = useLook();
  useEffect(() => (userId ? startOutbox(userId) : undefined), [userId]);
  useEffect(() => outbox.onSent(i => {
    if (i.kind === 'tick') return; // it stands ticked where it was tapped; nothing more to say
    const count = i.kind === 'students' ? (i.data as StudentsData).kids.length : 0;
    const message = i.kind === 'attendance' ? t('attendance.saved') : i.kind === 'plan' ? t('prep.plan-saved') : i.kind === 'review' ? t('review.saved-later') : count === 1 ? t('addstudents.one-student-added') : t('addstudents.count-students-added', { count });
    show({ kind: 'success', title: '', message, source: 'v6', autoDismissMs: 2300 });
  }), [t, show]);
  return null;
}
