// Signing out and work that is only on this phone (SO-01): asked about first, then removed. One place, so every Sign out counts and removes the same things.
import { classDrafts } from '../classes/localClassDrafts';
import { outbox } from './live';

export const hasUnsentWork = async () => (await Promise.all([outbox.unsent(), classDrafts.any()])).some(Boolean);
export const removeUnsentWork = () => Promise.all([outbox.wipe(), classDrafts.wipe()]);
