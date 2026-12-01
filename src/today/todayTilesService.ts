import { supabase } from '../auth/client';
import type { Invoice } from '../fees/model';
import { allMonthInvoices } from '../fees/service';
import type { ClassSession } from '../classes/model';
import type { Batch } from '../roster/model';
import { nextClass, type NextClass } from './todayTiles';

// Reads only: this month's invoices (existing fee view) and the next scheduled class (existing tables). Each part fails alone.
export type TodayHeaderData = { invoices: Invoice[] | null; next: NextClass | null; nextFailed: boolean };

export async function loadTodayHeader(academyId: string, timezone: string, month: string, now: Date = new Date()): Promise<TodayHeaderData> {
  if (!supabase) throw new Error('Client unavailable');
  const classes = async () => {
    const [s, b] = await Promise.all([
      supabase!.from('class_sessions').select('id,batch_id,starts_at,ends_at,room,status,attendance_revision').eq('academy_id', academyId).eq('status', 'scheduled').gte('starts_at', now.toISOString()).order('starts_at').limit(1),
      supabase!.from('batches').select('id,name').eq('academy_id', academyId),
    ]);
    if (s.error) throw s.error;
    if (b.error) throw b.error;
    return nextClass((s.data ?? []) as ClassSession[], (b.data ?? []) as Batch[], now, timezone);
  };
  const [fees, next] = await Promise.allSettled([allMonthInvoices(academyId, month), classes()]);
  return { invoices: fees.status === 'fulfilled' ? fees.value : null, next: next.status === 'fulfilled' ? next.value : null, nextFailed: next.status === 'rejected' };
}
