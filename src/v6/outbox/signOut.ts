// Signing out and work that is only on this phone (SO-01): asked about first, then removed. One place, so every Sign out counts and removes the same things.
// Only the coach's own: what another coach left waiting on a shared phone stays theirs for seven days (S-46), and nobody else is asked about it.
import { classDrafts } from '../classes/localClassDrafts';
import { outbox } from './live';

export const hasUnsentWork = async (owner?: string) => (await Promise.all([outbox.unsent(owner), classDrafts.any(owner)])).some(Boolean);
export const removeUnsentWork = (owner?: string) => Promise.all([outbox.wipe(owner), classDrafts.wipe(owner)]);
