// Sign-out asks first only when it would delete unsent work on this phone, by the same rule as src/auth/SignOutButton.tsx. An unreadable draft counts as one.
import { attendanceDrafts } from '../../classes/localDrafts';
import { observationDrafts } from '../../observations/localDrafts';
import { hasUnsentWork } from '../outbox/signOut';
import { onThisPhone } from '../record/store/here';
export async function hasUnsentDrafts(owner?: string, read: () => Promise<unknown[]> = () => Promise.all([attendanceDrafts.read(), observationDrafts.read(), hasUnsentWork(owner)])): Promise<boolean> {
  try { return (await read()).some(Boolean); } catch { return true; }
}
/** What is asked: words for drafts that can still be sent, or words that also name the sound and the unfinished recording of this phone (V6.6 section 5). */
export async function askedAs(owner?: string, any: (owner?: string) => Promise<boolean> = onThisPhone.any): Promise<'phone' | 'drafts'> { try { return await any(owner) ? 'phone' : 'drafts'; } catch { return 'phone'; } }
