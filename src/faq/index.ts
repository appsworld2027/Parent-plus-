// Content & Knowledge (module 31, W3.3): the FAQ engine's only public interface (MODULE-CONTRACTS section 2, module 31).
// React components are exported from ./ui (kept apart so the engine and node tests stay React-free).
export { besides, matchIntent, QUESTION_MAX } from './match';
export { answer, ask, fromSharedPage, safeFact, DEFAULT_CHIPS, UNKNOWN_TEXT, NOT_PUBLISHED_TEXT, CLASS_MINUTES } from './compose';
export { FAQ_INTENTS, EDITABLE_INTENTS } from './types';
export type { Intent, EditableIntent, FaqFacts, FaqAnswer, FaqRoute, FaqChip, SharedPageRow } from './types';
// Slice 2 (10.08): editor rules and the FAQ service (RPCs of candidate 1840).
export { draftErrors, ANSWER_MAX } from './editor';
export { loadMyFaq, saveFaq, loadSharedFaq } from './service';
export type { FaqRpcClient, FaqAnswers, MyFaq, FaqSaveResult } from './service';
