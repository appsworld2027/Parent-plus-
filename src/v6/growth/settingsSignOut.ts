// Sign-out asks first only when it would delete unsent work on this phone, by the same rule as src/auth/SignOutButton.tsx. An unreadable draft counts as one.
import { attendanceDrafts } from '../../classes/localDrafts';
import { observationDrafts } from '../../observations/localDrafts';
import { hasUnsentWork } from '../outbox/signOut';
export async function hasUnsentDrafts(owner?: string, read: () => Promise<unknown[]> = () => Promise.all([attendanceDrafts.read(), observationDrafts.read(), hasUnsentWork(owner)])): Promise<boolean> {
  try { return (await read()).some(Boolean); } catch { return true; }
}
