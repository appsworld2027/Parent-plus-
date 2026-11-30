// Loader for G6 cards: pages past 1000 rows, scopes every read to the academy, fails closed (CK-05, RP-05).
export type ReadClient = { from: (t: string) => any };
const PAGE = 500;
export async function pagedRows<T = Record<string, unknown>>(c: ReadClient, table: string, columns: string, academy: string, extra?: (b: any) => any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    let b = c.from(table).select(columns).eq('academy_id', academy); if (extra) b = extra(b);
    const r = await b.order(columns.split(',')[0], { ascending: true }).range(from, from + PAGE - 1);
    if (r.error) throw r.error; const d = (r.data ?? []) as T[]; out.push(...d); if (d.length < PAGE) return out;
  }
}
export type SessionRow = { id: string; batch_id: string; starts_at: string; status: string }; export type MarkRow = { session_id: string; student_id: string; status: string };
export async function loadAttendanceData(c: ReadClient, academy: string, sinceIso: string): Promise<{ sessions: SessionRow[]; marks: MarkRow[] }> {
  const sessions = await pagedRows<SessionRow>(c, 'class_sessions', 'id,batch_id,starts_at,status', academy, b => b.gte('starts_at', sinceIso)), marks: MarkRow[] = [];
  for (let i = 0; i < sessions.length; i += 100) marks.push(...await pagedRows<MarkRow>(c, 'attendance', 'session_id,student_id,status', academy, b => b.in('session_id', sessions.slice(i, i + 100).map(s => s.id))));
  return { sessions, marks };
}
