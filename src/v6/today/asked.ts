// How often parents asked about timings on the coach's public page while the coach was away (V6-STG-11, V6-GAP-31). The page counts questions by kind and day (src/analytics/record.ts), never who asked and not whether it had an answer:
// so this is a number of questions, not of parents.
type Rows = PromiseLike<{ data: unknown; error: unknown }>;
type Read = Rows & { select: (c: string) => Read; eq: (c: string, v: string) => Read; gt: (c: string, v: string) => Read; order: (c: string, o: { ascending: boolean }) => Read; limit: (n: number) => Read };
/** The day the server counts in. */
const DAY_IN = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Whole days after the last visit: what was asked on that day itself may have been before it. Home never waits long for this, and without an answer the line is not there. */
export async function askedSince(client: { from: (table: string) => unknown } | null, user: string, since: string, waitMs = 1500): Promise<number> {
  if (!client || !Number.isFinite(Date.parse(since))) return 0; const from = DAY_IN.format(new Date(since)); let timer: ReturnType<typeof setTimeout> | undefined;
  const read = async () => { const r = await (client.from('coach_page_daily_stats') as Read).select('day,questions').eq('user_id', user).gt('day', from).order('day', { ascending: false }).limit(31); if (r.error || !Array.isArray(r.data)) return 0;
    return (r.data as { day?: unknown; questions?: { timings?: unknown } | null }[]).reduce((n, row) => { const k = row.questions?.timings; return typeof row.day === 'string' && row.day > from && typeof k === 'number' && Number.isInteger(k) && k > 0 ? n + k : n; }, 0); };
  try { return await Promise.race([read(), new Promise<number>(done => { timer = setTimeout(done, waitMs, 0); })]); } catch { return 0; } finally { clearTimeout(timer); }
}
