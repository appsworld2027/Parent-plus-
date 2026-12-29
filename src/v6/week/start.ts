// Where unfinished setup opens.
import { supabase } from '../../auth/client';
import { checkHomeGate, takeStepThree } from '../../onboarding/homeGate';
import { takeHomeGate } from '../../onboarding/homeGateOnce';
import { liveGateDeps } from '../../onboarding/HomeGateMount';
import type { LaneModule } from '../shell/lane';
import { keptAside, keptMaking, keptWeek } from './kept';
import { sendKeptSetups } from './setupRecord';

/** `start` is told the academy, not its time zone; classes are written in the academy's own time. */
async function timezoneOf(academy: string): Promise<string> {
  const r = await supabase!.from('academies').select('timezone').eq('id', academy).maybeSingle();
  if (r.error) throw r.error;
  return (r.data as { timezone?: string } | null)?.timezone || 'Asia/Kolkata';
}
/** Step 3 is not finished: an owner with no class and no student starts here instead of on an empty Today. Apart from the screens: the shell asks this at every opening, before it knows whether one of them is needed. */
export const start: NonNullable<LaneModule['start']> = async ({ userId, academyId, role }) => {
  void sendKeptSetups(userId); // what the server has not heard yet (V6-R-57)
  const known = takeHomeGate(userId, academyId ?? ''); // the gate in front of the shell has just asked
  const next = takeStepThree(userId); if (!academyId || role !== 'owner') return null;
  // Asked at every opening, so this is where the weekly classes are kept ahead; it never holds the screen back, and no waiting week holds it up (QA-DEF-14990).
  const making = await keptMaking(userId), ahead = () => { void timezoneOf(academyId).then(async zone => (await import('./service')).keepWeekAhead(academyId, zone, making)) /* saving a week is not fetched before Home */.catch(() => undefined); };
  // A week typed and not yet saved comes first: the coach confirms it, and nothing typed is lost. Put aside, it waits under Classes.
  if ((await keptWeek(userId)).length || making.length) { ahead(); return (await keptAside(userId)) ? null : 'b_review'; }
  if (next) return 'b_schedule';
  const ask = () => checkHomeGate(liveGateDeps(academyId, role)), told = await (known ?? ask()); // the gate opens when it could read nothing: then it is asked once more, before a new coach lands on an empty Home
  if (!(known && told.source === 'open-on-failure' ? await ask() : told).ready) return 'b_schedule';
  ahead(); return null;
};
