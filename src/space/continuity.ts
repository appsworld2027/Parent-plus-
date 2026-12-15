// Studio continuity (requirements 11.12, 13.09): plain-words helpers over the engine's nextSuggestion and continueRoadmap.
// Pure; no IO, no clock (now is passed in). Never throws during render.
import type { AgeBand, ExpertisePack, Level } from '../curriculum';
import type { ClassSession } from '../classes/model';
import { continueRoadmap, nextSuggestion, type ContinuedRoadmap, type MonthRoadmap, type NextSuggestionInput } from '../teaching';

// "Follows week 2 of your roadmap · after <the plan just approved>". Empty string when there is nothing to say.
export function continuityNote(input: NextSuggestionInput): string {
  try {
    const { follows, plan } = nextSuggestion(input);
    if (follows.roadmapWeek === null) return '';
    const own = !!input.roadmap && !!input.sessionId && input.roadmap.weeks.some(w => w.sessions.some(s => s.sessionId === input.sessionId));
    const head = `Follows week ${follows.roadmapWeek} of your ${own ? '' : 'pack '}roadmap`;
    const last = input.lastApproved && input.lastApproved.pack === input.pack.code ? input.lastApproved : null;
    return last && follows.after ? `${head} · after ${last.title}` : head;
  } catch { return ''; }
}

// A class counts as taught when it is not cancelled and has finished before `now`.
export function taughtSessionIds(sessions: ClassSession[], batchId: string, now: Date): string[] {
  return sessions.filter(s => s.batch_id === batchId && s.status !== 'cancelled' && Date.parse(s.ends_at) <= now.getTime()).map(s => s.id);
}

export type NextRoadmapInput = { previous: MonthRoadmap; pack: ExpertisePack; sessions: ClassSession[]; taughtSessionIds: string[]; now: Date; timezone: string; ageBand?: AgeBand; level?: Level };
// 13.09: the next roadmap for the batch. A previous roadmap with no weeks (no roadmap made for this age group) is never
// continued into another age group's: null, and the studio keeps its own message.
export function nextRoadmapFor(i: NextRoadmapInput): ContinuedRoadmap | null {
  if (!i.previous.weeks.length) return null;
  try { return continueRoadmap({ previous: i.previous, taughtSessionIds: i.taughtSessionIds, pack: i.pack, sessions: i.sessions.filter(s => s.batch_id === i.previous.batchId), now: i.now, timezone: i.timezone, ageBand: i.ageBand, level: i.level }); }
  catch { return null; }
}
