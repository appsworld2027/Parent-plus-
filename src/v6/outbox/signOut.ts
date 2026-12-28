// Signing out and work that is only on this phone (SO-01): asked about first, then removed. One place, so every Sign out counts and removes the same things.
// Only the coach's own: what another coach left waiting on a shared phone stays theirs for seven days (S-46), and nobody else is asked about it.
import { classDrafts } from '../classes/localClassDrafts';
import { onThisPhone } from '../record/store/here';
import { feedbackForms } from '../students/forms';
import { outbox } from './live';

export const hasUnsentWork = async (owner?: string) => (await Promise.all([outbox.unsent(owner), classDrafts.any(owner), feedbackForms.any(), onThisPhone.any(owner) /* a kept sound or an unfinished recording (V6.6) */])).some(Boolean);
export const removeUnsentWork = (owner?: string) => Promise.all([outbox.wipe(owner), classDrafts.wipe(owner), feedbackForms.wipe(), onThisPhone.wipe(owner)]);
/** The service ended the session, or no sign-in is stored at all: nobody was asked, so marks (ids only) wait for the same coach, and everything that can hold a name goes. */
export const removeNames = () => Promise.all([outbox.leaveOnly(i => i.kind === 'attendance'), feedbackForms.wipe(), onThisPhone.wipe()]);
