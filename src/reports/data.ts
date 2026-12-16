// Shared read helpers for G6 cards. Every read is scoped to the academy, paged past the 1000-row default, and rejects on any error.
type Q = { select: (c: string) => Q; eq: (c: string, v: unknown) => Q; gte: (c: string, v: unknown) => Q; in: (c: string, v: unknown[]) => Q; order: (c: string) => Q; range: (a: number, b: number) => PromiseLike<{ data: unknown[] | null; error: unknown }> };
export type ReadClient = { from: (t: string) => unknown };
const q = (c: ReadClient, t: string) => c.from(t) as Q;
// Safety bound (P204): 200 pages x 500 = 100,000 rows, far past any coach's data. A source that ignores the range and always answers a
// full page would otherwise loop and grow without limit until the tab is killed; past the bound the read fails like any other read error.
export const MAX_PAGES = 200;
export async function pagedRows<T = Record<string, unknown>>(c: ReadClient, table: string, columns: string, academy: string, extra?: (b: Q) => Q, orderBy: string[] = ['id']): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; ; offset += 500) {
    if (offset / 500 >= MAX_PAGES) throw new Error(`Too many rows in ${table}.`);
    let b = q(c, table).select(columns).eq('academy_id', academy); if (extra) b = extra(b);
    for (const o of orderBy) b = b.order(o); const r = await b.range(offset, offset + 499);
    if (r.error) throw r.error; all.push(...((r.data ?? []) as T[])); if ((r.data?.length ?? 0) < 500) return all;
  }
}
export type SessionRow = { id: string; batch_id: string; starts_at: string; status: string };
export type MarkRow = { session_id: string; student_id: string; status: string };
export async function loadAttendanceData(c: ReadClient, academy: string, sinceIso: string) {
  const sessions = await pagedRows<SessionRow>(c, 'class_sessions', 'id,batch_id,starts_at,status', academy, b => b.gte('starts_at', sinceIso));
  const marks: MarkRow[] = [];
  for (let i = 0; i < sessions.length; i += 100) marks.push(...await pagedRows<MarkRow>(c, 'attendance', 'session_id,student_id,status', academy, b => b.in('session_id', sessions.slice(i, i + 100).map(s => s.id)), ['session_id', 'student_id']));
  return { sessions, marks };
}
