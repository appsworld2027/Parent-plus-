// Whom a tip is for: the coach's stage and type, from the same facts and rules as Today (src/v6/today, src/v6/coachType). Not known: no tip, because a wrong one speaks to somebody else.
import { appRole } from '../../auth/role';
import { supabase } from '../../auth/client';
import type { CoachTypeId, JourneyStage } from '../../curriculum';
import { batchNames } from '../../staff/staffBatches';
import { typeOfRows } from '../coachType';
import { loadTodayRows } from '../today/load';
import { buildToday, type TodayRows } from '../today/model';
import { academyMembers } from './academyRead';

export type TipFacts = { stage: JourneyStage; coachType: CoachTypeId };
export function tipFactsOf(rows: TodayRows, role: ReturnType<typeof appRole>, now: Date): TipFacts | null {
  if (rows.courseUnknown) return null;
  const { stage, facts } = buildToday(rows, now), coachType = typeOfRows(rows, role, facts.daysAway, now); return coachType && { stage, coachType };
}
export async function loadTipFacts(academy: { id: string; timezone: string }, userId: string, role: ReturnType<typeof appRole>): Promise<TipFacts | null> {
  const staff = async () => { const all = role === 'Owner' ? await academyMembers(supabase as never, academy.id) : null; return all ? all.some(m => m.role !== 'owner') : undefined; };
  return tipFactsOf(await loadTodayRows({ academyId: academy.id, userId, timezone: academy.timezone, batchNames, staff }), role, new Date());
}
