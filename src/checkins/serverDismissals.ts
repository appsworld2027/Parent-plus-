import { supabase } from '../auth/client';
import type { Checkin } from './streakRules';

// QA-DEF-2502 / S-37 (candidate 202612061510): dismissals are kept on the server so every device of the owner hides the same
// child, batch and latest missed class. Ids only; device storage stays as the offline fallback.
export type DismissRemote = { list: (academy: string) => Promise<string[]>; dismiss: (academy: string, r: Pick<Checkin, 'studentId' | 'batchId' | 'lastSessionId'>) => Promise<void> };
export const serverDismissals: DismissRemote = {
  async list(academy) {
    if (!supabase) return [];
    const r = await (supabase as never as { from: (t: string) => any }).from('checkin_dismissals').select('student_id,batch_id,last_session_id').eq('academy_id', academy).limit(1000);
    if (r.error) throw r.error;
    return ((r.data ?? []) as { student_id: string; batch_id: string; last_session_id: string }[]).map(x => `${x.student_id}|${x.batch_id}|${x.last_session_id}`);
  },
  async dismiss(academy, r) {
    if (!supabase) throw new Error('Client unavailable');
    const res = await supabase.rpc('dismiss_checkin', { target_academy: academy, target_student: r.studentId, target_batch: r.batchId, target_session: r.lastSessionId });
    if (res.error) throw res.error;
  },
};
