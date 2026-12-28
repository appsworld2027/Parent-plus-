// Signing out and work that is only on this phone (SO-01): asked about first, then removed. One place, so every Sign out counts and removes the same things.
// Only the coach's own: what another coach left waiting on a shared phone stays theirs for seven days (S-46), and nobody else is asked about it.
import { classDrafts } from '../classes/localClassDrafts';
import { onThisPhone } from '../record/store/here';
import { feedbackForms } from '../students/forms';
import { outbox, perTab } from './live';

export const hasUnsentWork = async (owner?: string) => (await Promise.all([outbox.unsent(owner), classDrafts.any(owner), feedbackForms.any(), onThisPhone.any(owner) /* a kept sound or an unfinished recording (V6.6) */])).some(Boolean);
export const removeUnsentWork = (owner?: string) => Promise.all([outbox.wipe(owner), classDrafts.wipe(owner), feedbackForms.wipe(), onThisPhone.wipe(owner)]);
const again = async (work: () => Promise<unknown>) => { try { return await work(); } catch { await new Promise(r => setTimeout(r, 2_000)); return work(); } };
/** The service ended the session, or no sign-in is stored at all: nobody was asked, so marks (ids only) wait for the same coach, and everything that can hold a name goes.
 *  Sounds and the draft of Record stay locked to their coach until they run out, that coach signs out, or another one signs in (src/v6/record/store), in two cases where nobody ended anything:
 *  `closed`: the app was opened and nobody is signed in. Where the sign-in belongs to the tab that says only that this is a new tab, and another one may be recording.
 *  `keep`: the coach left a screen that promised to keep the drafts (a cancelled new password, no connection), and was not asked about the sounds. */
export const removeNames = ({ owner, closed = false, keep = false }: { owner?: string; closed?: boolean; keep?: boolean } = {}) => Promise.all([outbox.leaveOnly(i => i.kind === 'attendance'), feedbackForms.wipe(), keep || (closed && perTab) ? onThisPhone.sweep() : again(() => onThisPhone.wipe(owner))]);
