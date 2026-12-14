// Requirement 10.14: reads the coach's own rows of public.coach_page_daily_stats (owner-only RLS; candidate
// supabase/candidates/202612141870_page_daily_stats.sql, NOT APPLIED until the orchestrator applies it). Mapping only; errors fail closed
// to "not shown". The caller passes the client (no Supabase import here) and `today`.
import { pageStats, PAGE_STATS_DAYS, type PageDayRow, type PageStats } from './pageStats';

type Result = PromiseLike<{ data: unknown; error: { message?: string } | null }>;
type Chain = Result & { select(cols: string): Chain; gte(col: string, v: string): Chain; order(col: string, o: { ascending: boolean }): Chain; limit(n: number): Chain };
export type PageStatsClient = { from(table: 'coach_page_daily_stats'): Chain };

export async function loadPageStats(client: PageStatsClient, today: string): Promise<{ ok: boolean; stats: PageStats }> {
  const from = new Date(Date.parse(`${today}T12:00:00Z`) - (PAGE_STATS_DAYS - 1) * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await client.from('coach_page_daily_stats').select('day, views, requests, questions').gte('day', from)
    .order('day', { ascending: false }).limit(PAGE_STATS_DAYS);
  if (error) return { ok: false, stats: pageStats([], { today }) };
  return { ok: true, stats: pageStats((data as PageDayRow[] | null) ?? [], { today }) };
}
