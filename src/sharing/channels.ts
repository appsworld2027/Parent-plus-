// A8: only public marketing text (page link and coach-approved public text) may leave the app. Child reports never do
// (src/privacy/childContentChannels.ts is a fixed policy). There is no WhatsApp link builder here: the V4 R-G2 allow-list
// keeps those in src/outbound, so the coach reaches WhatsApp through the system share sheet (D-V4P-L10-03).
import type { ShareKind } from './types';

export const shareAllowed = (kind: ShareKind): boolean => kind === 'public';
