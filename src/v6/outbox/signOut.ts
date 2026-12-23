// Signing out and work that is only on this phone (SO-01): asked about first, then removed. One place, so every Sign out counts and removes the same things.
import { classDrafts } from '../classes/localClassDrafts';
import { feedbackForms } from '../students/forms';
import { outbox } from './live';

export const hasUnsentWork = async () => (await Promise.all([outbox.unsent(), classDrafts.any(), feedbackForms.any()])).some(Boolean);
export const removeUnsentWork = () => Promise.all([outbox.wipe(), classDrafts.wipe(), feedbackForms.wipe()]);
/** The service ended the session, or the app opened with nobody signed in: nobody was asked, so marks (ids only) wait for the same coach, and everything that can hold a name goes. */
export const removeNames = () => Promise.all([outbox.wipe(i => i.kind === 'attendance'), feedbackForms.wipe()]);
