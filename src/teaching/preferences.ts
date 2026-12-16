// (Moved to src/teaching so the daily Try This pick can use it without a cycle; src/experience/preferences.ts re-exports.)
// Preference learning (W4; requirement 1.08). Saved, tried, useful and dismissed signals change the ranking of later
// suggestions: useful ranks up most, saved (remembered after trying) next, dismissed ("not relevant") is hidden for
// 30 days and then returns ranked last. Pure and deterministic: the date is passed in; no clock, no I/O.
// Note (D-V4P-L3-05): the daily Try This pick (src/teaching/tryThis.ts) keeps its stricter W1 rule (never again).
import type { IdeaHistory, IdeaRecord } from './tryThis';

export const PREFERENCE_WEIGHTS = { useful: 3, saved: 2, returned: -1 } as const;
export const DISMISS_HIDE_DAYS = 30;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const STATES = new Set(['shown', 'saved', 'tried', 'useful', 'not_relevant']);
const dayNumber = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;

function latest(history: IdeaHistory, id: string): IdeaRecord | null {
  let found: IdeaRecord | null = null;
  // The newest record by date wins (P126); on the same date, the later entry.
  for (const r of history) if (r && r.id === id && STATES.has(r.state) && DAY.test(r.date) && !Number.isNaN(dayNumber(r.date)) && (!found || r.date >= found.date)) found = r;
  return found;
}

// null = hidden today. 0 = neutral (no signal, shown or tried without saving).
export function preferenceScore(id: string, history: IdeaHistory, today: string): number | null {
  if (!DAY.test(today) || Number.isNaN(dayNumber(today))) throw new Error('Unknown date.');
  const r = latest(history, id);
  if (!r) return 0;
  if (r.state === 'not_relevant') return dayNumber(today) - dayNumber(r.date) < DISMISS_HIDE_DAYS ? null : PREFERENCE_WEIGHTS.returned;
  return (r.state === 'useful' ? PREFERENCE_WEIGHTS.useful : 0) + (r.state === 'saved' || r.savedOn ? PREFERENCE_WEIGHTS.saved : 0);
}

// Highest score first; ties keep the original order. Hidden items are left out. Inputs are not changed.
export function rankByPreference<T extends { id: string }>(items: readonly T[], history: IdeaHistory, today: string): T[] {
  const scored = items.map((item, i) => ({ item, i, s: preferenceScore(item.id, history, today) }));
  return scored.filter(x => x.s !== null).sort((a, b) => (b.s as number) - (a.s as number) || a.i - b.i).map(x => x.item);
}
