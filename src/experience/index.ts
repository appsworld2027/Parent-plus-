// Dynamic Experience Engine: public interface (ARCHITECTURE.md section 12). UI cards arrive in W2.
export type * from './types';
export { APPROVED_ACTIONS } from './types';
export { buildContext, lifecycleOf, sessionLabel, todaySafePack } from './context';
export type { ContextInput } from './context';
export { CARD_REGISTRY } from './registry';
export { decide, dismissCard, PACK_BONUS } from './decide';
export type { Decision } from './decide';
export { composeFeed } from './compose';
export { SUGGESTED_ACTIVITY_LABEL, suggestedActivity, withoutSuggestion } from './suggestion';
export { createEventBus, EVENT_TYPES } from './events';
export type { EventBus, ExperienceEvent } from './events';
export { runFirstValue } from './pipelines';
export type { FirstValueInput, FirstValueResult, FirstValueStages, PageDraftOutcome } from './pipelines';
// W2.6 experience service (L3): stored behaviour and saves; takes the client as a parameter (no Supabase import here).
export { behaviourFromPrefs, dismissalsFromPrefs, loadDismissals, loadFirstTaughtAt, markCelebrated, markSeen, saveDismissal } from './service';
export { preferenceScore, rankByPreference } from './preferences';
