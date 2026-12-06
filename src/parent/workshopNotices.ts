import type { CoachLink } from './model';
// V7 S-42 (P98): in-app camp cancellation notices for the family. workshop_notices carries ids, kind and dates only (no child content);
// the database returns only rows of children the parent is ACTIVELY linked to (policy workshop_notices_parent_read). Rows that do not match
// a link given here are dropped as well (defence in depth).
export type WorkshopNotice = { id: string; academy_id: string; student_id: string; workshop_id: string; kind: 'cancelled'; created_at: string; academy_name: string };
type Query = { select(c: string): Query; in(c: string, v: string[]): Query; order(c: string, o: { ascending: boolean }): Query; limit(n: number): PromiseLike<{ data: unknown[] | null; error: unknown }> };
export type NoticeClient = { from(table: string): Query };
export async function loadWorkshopNotices(client: NoticeClient | null | undefined, links: Pick<CoachLink, 'academy_id' | 'student_id' | 'active' | 'academy_name'>[]): Promise<WorkshopNotice[]> {
  const live = links.filter(l => l.active);
  if (!client || !live.length) return [];
  const r = await client.from('workshop_notices').select('id,academy_id,student_id,workshop_id,kind,created_at').in('student_id', [...new Set(live.map(l => l.student_id))]).order('created_at', { ascending: false }).limit(20);
  if (r.error) throw new Error('Camp notices could not be loaded');
  return ((r.data ?? []) as Omit<WorkshopNotice, 'academy_name'>[]).flatMap(n => {
    const l = live.find(x => x.academy_id === n.academy_id && x.student_id === n.student_id);
    return l && n.kind === 'cancelled' ? [{ ...n, academy_name: l.academy_name }] : [];
  });
}
