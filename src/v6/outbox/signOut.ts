// Signing out and work that is only on this phone (SO-01): asked about first, then removed. One place, so every Sign out counts and removes the same things.
// Only the coach's own: what another coach left waiting on a shared phone stays theirs for seven days (S-46), and nobody else is asked about it.
import { classDrafts } from '../classes/localClassDrafts';
import { onThisPhone } from '../record/store/here';
import { pictureWaits } from '../picture/waits';
import { feedbackForms } from '../students/forms';
import { outbox } from './live';

export const hasUnsentWork = async (owner?: string) => (await Promise.all([outbox.unsent(owner), classDrafts.any(owner), feedbackForms.any(), pictureWaits()])).some(Boolean);
/** A kept sound or an unfinished recording (V6.6). Asked apart: the phone's store takes a moment longer, and a question that is due anyway does not wait for it. */
export const hasSoundHere = (owner?: string) => onThisPhone.any(owner);
export const removeUnsentWork = (owner?: string) => Promise.all([outbox.wipe(owner), classDrafts.wipe(owner), feedbackForms.wipe(), onThisPhone.wipe(owner)]);
const again = async (work: () => Promise<unknown>) => { try { return await work(); } catch { await new Promise(r => setTimeout(r, 2_000)); return work(); } };
/** The service ended the session, or no sign-in is stored at all: nobody was asked, so what waits in the outbox stays locked to its coach for seven days (S-46, SS-05, SS-06, QA-DEF-15068), and feedback being written goes.
 *  Sounds and the draft of Record stay locked to their coach until they run out, that coach signs out, or another one signs in (src/v6/record/store), in two cases where nobody ended anything:
 *  `closed`: the app was opened and nobody is signed in: it may be a new tab beside the one that records (P314, 28 Dec 2026: never because a tab has no session).
 *  `keep`: the coach left a screen that promised to keep the drafts (a cancelled new password, no connection), and was not asked about the sounds. */
export const removeNames = ({ owner, closed = false, keep = false }: { owner?: string; closed?: boolean; keep?: boolean } = {}) => Promise.all([outbox.sweep(), feedbackForms.wipe(), keep || closed ? onThisPhone.sweep() : again(() => onThisPhone.wipe(owner))]);
