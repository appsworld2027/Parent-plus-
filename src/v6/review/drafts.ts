// The unfinished review of the signed-in coach. In memory for now: it moves to the phone's own store of src/v6/record as soon as that is there (10-V6.6-CHANGES 5: one store, never localStorage). A sound stays beside it, never sent from here.
import { useSyncExternalStore } from 'react';
import { seen } from '../shell/seen';
import type { ReviewDraft } from './draft';

export const DRAFT_MS = 24 * 3_600_000;
type Kept = { owner: string; academy: string; draft: ReviewDraft; sounds: Map<string, Blob> };
let kept: Kept | null = null; const listeners = new Set<() => void>(), tell = () => listeners.forEach(l => l());
export const drafts = {
  /** Worth keeping: something was said, written or tapped. */
  keep(owner: string, academy: string, draft: ReviewDraft, sounds: Map<string, Blob>, now = Date.now()) { kept = { owner, academy, draft: { ...draft, at: now }, sounds }; tell(); },
  of(owner: string, academy: string, now = Date.now()): Kept | null { if (kept && now - kept.draft.at > DRAFT_MS) kept = null; return kept && kept.owner === owner && kept.academy === academy ? kept : null; },
  discard() { if (kept) { kept = null; tell(); } },
  any: (owner?: string) => !!kept && (!owner || kept.owner === owner),
};
seen.onForget(() => drafts.discard());
/** For Home and Feedback: the class of the unfinished review, or null. */
export const useDraftReview = (owner: string, academy: string) => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => drafts.of(owner, academy)?.draft ?? null, () => null);
