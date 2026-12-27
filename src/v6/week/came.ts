// How the coach's week came in, for the coach type (V6-PER-03, src/v6/coachType). Told and forgotten: the coach never waits for it and is never told it failed; then the app simply does not know.
import { supabase } from '../../auth/client';
import type { WeekFrom } from '../coachType';

type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<unknown> };
export function rememberWeekWay(way: WeekFrom, client = supabase as unknown as Rpc | null): void {
  try { void Promise.resolve(client?.rpc('v6_week_came', { p_way: way })).catch(() => undefined); } catch { /* as above */ }
}
