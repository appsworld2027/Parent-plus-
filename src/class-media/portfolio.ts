// V7 W5-T2 portfolio and reading clips. Pure rules; no storage calls here. A child's portfolio is media the coach approved for the family,
// that is ready, shows this child, and has consent (including parent sharing) for EVERY pictured child. Clips are short; links expire.
import { canUseMedia, type ClassMedia, type MediaConsent } from './model';
export const MAX_CLIP_SECONDS = 30;
export const PORTFOLIO_URL_TTL_SECONDS = 300;
export const checkClip = (seconds: number): string | null => Number.isFinite(seconds) && seconds > 0 && seconds <= MAX_CLIP_SECONDS ? null : `A reading clip must be up to ${MAX_CLIP_SECONDS} seconds. Record a shorter one.`;
export function portfolioFor(child: string, media: ClassMedia[], consents: MediaConsent[], approved: ReadonlySet<string>): ClassMedia[] {
  return media.filter(x => x.state === 'ready' && approved.has(x.id) && x.subject_ids.includes(child) && canUseMedia(consents, x.subject_ids, x.kind, true))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export type HandoffRow = { student_id: string; media_ids: string[]; state: string };
/** A coach-reviewed handoff for this child (not cancelled) is the coach's approval of the media in it for this family. */
export function approvedMediaIds(handoffs: HandoffRow[], child: string): Set<string> {
  return new Set(handoffs.filter(x => x.student_id === child && x.state !== 'cancelled').flatMap(x => x.media_ids));
}
