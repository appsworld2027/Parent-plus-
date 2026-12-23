// What a coach already has when they bring no week of their own (an invited coach): their classes, and the sessions of the coming week.
import type { SaveResult } from './save';

export type AssignedRead = {
  batches: () => Promise<{ id: string; archived_at?: string | null }[]>;
  sessionsFrom: (iso: string) => Promise<{ batch_id: string; starts_at: string; status?: string }[]>;
};
const WEEK = 7 * 86_400_000;

export async function assignedWeek(read: AssignedRead, now: Date): Promise<SaveResult> {
  const [batches, sessions] = await Promise.all([read.batches(), read.sessionsFrom(now.toISOString())]);
  const mine = new Set(batches.filter(b => !b.archived_at).map(b => b.id));
  const soon = sessions.filter(s => mine.has(s.batch_id) && s.status !== 'cancelled' && Date.parse(s.starts_at) < now.getTime() + WEEK);
  return { classes: mine.size, sessions: soon.length, failed: 0, error: null };
}
