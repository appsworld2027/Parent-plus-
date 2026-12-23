// What a coach already has when they bring no week of their own (an invited coach): their classes, and their sessions a week.
import { localParts } from '../../classes/model';
import type { SaveResult } from './save';

export type AssignedRead = {
  batches: () => Promise<{ id: string; archived_at?: string | null }[]>;
  sessionsFrom: (iso: string) => Promise<{ batch_id: string; starts_at: string; status?: string }[]>;
};
// Read as the classes screen before it reads (v6_invited_classes): the weekday and time slots of the next two weeks, so one
// cancelled date or a class already begun today does not take a weekly class away (QA-DEF-13488).
const READ = 14 * 86_400_000;

export async function assignedWeek(read: AssignedRead, now: Date, timezone: string): Promise<SaveResult> {
  const [batches, sessions] = await Promise.all([read.batches(), read.sessionsFrom(now.toISOString())]);
  const mine = new Set(batches.filter(b => !b.archived_at).map(b => b.id));
  const soon = sessions.filter(s => mine.has(s.batch_id) && s.status !== 'cancelled' && Date.parse(s.starts_at) < now.getTime() + READ);
  const weekly = new Set(soon.map(s => { const at = localParts(s.starts_at, timezone); return `${s.batch_id}|${new Date(`${at.date}T12:00:00Z`).getUTCDay()}|${at.time}`; }));
  return { classes: mine.size, sessions: weekly.size, failed: 0, error: null };
}
