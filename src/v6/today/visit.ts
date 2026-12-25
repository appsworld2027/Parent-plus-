// When a visit to Today is noted as the last one. An ordinary one at once. A welcome back only when the coach went on from it, so "Remind me later" has nothing to undo: no request, and its word holds without a connection (QA-DEF-13579).
import type { createPutOff } from './putOff';
import { SHORT_AWAY_DAYS } from './stage';

type Kept = ReturnType<typeof createPutOff>;
export type Visitor = { user: string; academy: string; day: string };
/** `moved`: welcome backs of this day the coach went on from. The note about it may still be on its way or lost, so the old date is not believed again. */
export function createVisit({ save, putOff, moved, wasAway }: { save: (at: Date) => void; putOff: Kept; moved: Kept; /** They are back after a week or longer; `from`: the visit before. */ wasAway?: (who: Visitor, from: string, until: Date) => void }) {
  let owed: (Visitor & { last: string }) | null = null;
  return {
    /** The last visit as Today should see it. */
    open(who: Visitor, last: string | null, away: number | null, now: Date): string | null {
      owed = null; const { user, academy, day } = who;
      if (putOff.has(user, academy, day)) return null;
      if (moved.has(user, academy, day)) { save(now); return null; }
      if ((away ?? 0) >= SHORT_AWAY_DAYS && last) { owed = { ...who, last }; return last; }
      save(now); return last;
    },
    /** The coach went on to another screen. */
    leave(now: Date) { if (!owed) return; moved.add(owed.user, owed.academy, owed.day); wasAway?.(owed, owed.last, now); owed = null; save(now); },
    later() { if (!owed) return; putOff.add(owed.user, owed.academy, owed.day); owed = null; },
  };
}
