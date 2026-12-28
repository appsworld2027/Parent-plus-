// Words of Voice that wait on this phone, not in a draft of the server (QA-DEF-15048): there is nothing to assign, to close or to discard there. Apart from spoken.ts, because Home asks for them too.
import type { PendingDraft } from '../../voice/service';

export type SpokenDraft = PendingDraft & { here: true };
export const isHere = <T extends object>(d?: T | null): d is T & { here: true } => (d as { here?: unknown } | null | undefined)?.here === true;
