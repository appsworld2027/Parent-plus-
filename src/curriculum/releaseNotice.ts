// G+5 release notice (founder directive, 16 Dec 2026; replaces the earlier blocking sign-off gate). Sport packs (gymnastics,
// skating, martial arts) are FULLY USABLE by every coach. A pack whose `review.reviewRequired` is set carries a visible,
// NON-BLOCKING notice: it never holds, disables or hides anything. Content safety guards (supervision, age band, equipment,
// gated skills in packs/safety.ts and the planner) are separate and unchanged. Pure; no IO. The text lives in the string table
// under the key below (English and Hindi); DRAFT_NOTICE_EN is the founder's exact wording, kept here for tests and fallbacks.
import type { AnyPack } from './packs/manifests';

export const DRAFT_NOTICE_KEY = 'pack.draftNotice' as const;
export const DRAFT_NOTICE_EN = 'Draft content: not yet reviewed by a qualified coach. Use your own judgement and supervise children.';
export type ReleaseState = { usable: true; notice: false } | { usable: true; notice: true; noticeKey: typeof DRAFT_NOTICE_KEY; text: string };

export function packReleaseState(pack?: Pick<AnyPack, 'code'> & { review?: { reviewRequired?: boolean } } | null): ReleaseState {
  const flagged = !!pack && typeof pack === 'object' && !!pack.review && typeof pack.review === 'object' && pack.review.reviewRequired === true;
  return flagged ? { usable: true, notice: true, noticeKey: DRAFT_NOTICE_KEY, text: DRAFT_NOTICE_EN } : { usable: true, notice: false };
}
