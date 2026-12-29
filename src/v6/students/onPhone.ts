// Words of Voice that wait on this phone, not in a draft of the server (QA-DEF-15048): there is nothing to assign, to close or to discard there. Apart from spoken.ts, because Home asks for them too.
import { SAFETY_FLAGS } from '../../../supabase/functions/voice-draft/splitByChild';
import type { PendingDraft } from '../../voice/service';

/** Said about harm: for the coach alone. As isSafetyFlag of the voice service, without its sign-in. */
export const isHarm = (flag?: string | null): boolean => (SAFETY_FLAGS as readonly string[]).includes(flag ?? '');

export type SpokenDraft = PendingDraft & { here: true; /** Words only one of two listeners heard: shown to the coach before anything goes to a parent. */ unsure?: string[]; /** Sentences as the other listener heard them, harm first. */ other?: string[] };
/** Nothing in it may be sent: it waits on this phone for the coach alone, and stands in nobody's way (P358). */
export const onlyHarm = (d: { items: { flag?: string | null }[] }): boolean => d.items.length > 0 && d.items.every(i => isHarm(i.flag));
export const isHere = <T extends object>(d?: T | null): d is T & { here: true } => (d as { here?: unknown } | null | undefined)?.here === true;
