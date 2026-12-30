// The one way Home's facts are read. The gate in front of the shell may ask for them while it still waits for its own answer; Home then takes that answer instead of asking a second time (PR #965).
// Nothing is shown from here: the coach and the academy are known before it is asked, and only Home shows it. Set-up or a kept week may open instead and save something Home shows: then it is dropped, and Home asks anew.
import { supabase } from '../../auth/client';
import { onWrite } from '../../auth/writes';
import { loadCoachTypeWords } from '../../library';
import { batchNames } from '../../staff/staffBatches';
import { staffQuestion } from '../coachType/staff';
import { academyMembers } from '../growth/academyRead';
import { seen } from '../shell/seen';
import { feedbackForms } from '../students/forms';
import { savedForOwner } from '../students/ownerReview';
import { changesHome } from './changes';
import { loadTodayRows, type LoadInput } from './load';
import type { TodayRows } from './model';
import { loadTeam } from './team';

/** `asks`: whether to ask who else works here, which only the owner's coach type needs. */
export type TodayAsk = { academyId: string; userId: string; timezone: string; asks: boolean };
type Later = NonNullable<LoadInput['later']>;
const staffIn = staffQuestion(academy => academyMembers(supabase as never, academy)), of = (a: TodayAsk) => [a.academyId, a.userId, a.timezone, a.asks].join(' ');
const read = ({ academyId, userId, timezone, asks }: TodayAsk, later: Later): Promise<TodayRows> => loadTodayRows({ academyId, userId, timezone, batchNames, later, staff: () => staffIn(academyId, asks), team: () => loadTeam(supabase, academyId, userId),
  spoken: () => feedbackForms.waiting(userId, academyId), ...(asks ? { forOwner: () => savedForOwner(academyId) } : {}) });

/** Only for the opening that asked: older facts are read again. */
export const GOOD_MS = 10_000;
let ahead: { of: string; at: number; rows: Promise<TodayRows>; hear: (later: Later) => void } | null = null;
seen.onForget(() => { ahead = null; });
// The rule of changes.ts, but for the gate's own mark that set-up is done: it is sent at such openings while the answer is on its way, and nothing Home reads depends on it.
onWrite(w => { if (w.name !== 'coach_onboarding_set' && changesHome(w)) ahead = null; });
export function askAhead(ask: TodayAsk): void {
  let home: Later | null = null; const early: Parameters<Later>[0][] = [], rows = read(ask, f => { if (home) home(f); else early.push(f); });
  rows.catch(() => undefined); // Home hears it
  void loadCoachTypeWords().catch(() => undefined); // Home waits for these too; asked again there after a failure
  ahead = { of: of(ask), at: Date.now(), rows, hear: later => { home = later; early.forEach(f => later(f)); } };
}
/** The answer that was asked ahead for this coach and academy, or a new one. Whoever asks, what was ahead is gone. */
export function todayRows(ask: TodayAsk, later: Later): Promise<TodayRows> {
  const was = ahead; ahead = null; if (!was || was.of !== of(ask) || Date.now() - was.at > GOOD_MS) return read(ask, later);
  was.hear(later); return was.rows;
}
