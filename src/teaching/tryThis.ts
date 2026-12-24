// Module M12 Try This Out (requirements 12.01, 12.03–12.06, 12.08). One idea a day per coach, deterministic.
import { fnv1a, type Activity, type AgeBand, type ExpertisePack } from '../curriculum';
import { preferenceScore } from './preferences';
import { fitsGate, isGated, SAFE_ALTERNATIVE, superviseReason } from './planner';

export const IDEA_STATES = ['shown', 'saved', 'tried', 'useful', 'not_relevant'] as const;
export type IdeaState = (typeof IDEA_STATES)[number];
export type IdeaRecord = { id: string; state: IdeaState; date: string; savedOn?: string; /** How often it was put aside; left out where the database does not count yet. */ times?: number };
export type IdeaHistory = IdeaRecord[];
export type TryThisInput = { pack: ExpertisePack; coachId: string; date: string; history: IdeaHistory; maxMinutes?: 5 | 10 | 20; ageBand?: AgeBand; equipment?: string[] };

const REPEAT_DAYS = 14;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export function pickTryThis(input: TryThisInput): Activity | null {
  const { pack, history } = input;
  const never = new Set(history.filter(h => h.state === 'not_relevant').map(h => h.id));
  let pool = pack.activities.filter(a => !never.has(a.id) && (!pack.physical || a.supervised));
  if (input.maxMinutes) pool = pool.filter(a => a.minutes <= input.maxMinutes!);
  // Age band is strict: an idea made for older children is never offered to a younger class.
  if (input.ageBand) pool = pool.filter(a => a.ageBands.includes(input.ageBand!));
  // G+1 safety gate (same rule as the planner): physical packs never fall back on age or equipment.
  if (pack.physical) pool = pool.filter(a => fitsGate(pack, input, a));
  if (!pool.length) return null;
  const last = new Map(history.map(h => [h.id, h.date]));
  const fresh = pool.filter(a => { const d = last.get(a.id); return !d || daysBetween(d, input.date) >= REPEAT_DAYS; });
  if (!fresh.length) return [...pool].sort((a, b) => (last.get(a.id) ?? '').localeCompare(last.get(b.id) ?? ''))[0];
  // 1.08: ideas the coach marked useful (then saved) come first; among equals the daily hash still decides, so with no signals nothing changes.
  const score = (a: Activity) => { try { return preferenceScore(a.id, history, input.date) ?? 0; } catch { return 0; } };
  const best = Math.max(...fresh.map(score));
  const top = fresh.filter(a => score(a) === best);
  return top[fnv1a(input.coachId + input.date) % top.length];
}

// One record per idea holding the latest state; "saved" is remembered even after the idea is tried.
export function markIdea(history: IdeaHistory, id: string, state: IdeaState, date: string): IdeaHistory {
  if (!IDEA_STATES.includes(state)) throw new Error(`Unknown idea state "${state}".`);
  const prev = history.find(h => h.id === id);
  const savedOn = state === 'saved' ? date : state === 'not_relevant' ? undefined : prev?.savedOn;
  const next: IdeaRecord = { id, state, date, ...(savedOn ? { savedOn } : {}) };
  return [...history.filter(h => h.id !== id), next];
}

export function savedIdeas(history: IdeaHistory): string[] {
  return history.filter(h => h.savedOn).sort((a, b) => b.savedOn!.localeCompare(a.savedOn!) || a.id.localeCompare(b.id)).map(h => h.id);
}

// The gate made visible for Try This: null idea → safe alternative and a "Supervise" reason; gated = age or equipment unknown.
export type SafeIdea = { idea: Activity | null; gated: boolean; alternative?: string; reason?: string };
export function safeTryThis(input: TryThisInput): SafeIdea {
  const gated = isGated(input.pack, input);
  const idea = pickTryThis(input);
  if (!input.pack.physical) return { idea, gated: false };
  if (!idea) return { idea, gated, alternative: SAFE_ALTERNATIVE, reason: superviseReason(input.pack, input) };
  return gated ? { idea, gated, reason: superviseReason(input.pack, input) } : { idea, gated };
}
