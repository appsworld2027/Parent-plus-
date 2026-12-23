// Sign-out asks first only when it would delete unsent work on this phone, by the same rule as src/auth/SignOutButton.tsx. An unreadable draft counts as one.
import { attendanceDrafts } from '../../classes/localDrafts';
import { observationDrafts } from '../../observations/localDrafts';
import { outbox } from '../outbox/live';
export async function hasUnsentDrafts(read: () => Promise<unknown[]> = () => Promise.all([attendanceDrafts.read(), observationDrafts.read(), outbox.unsent()])): Promise<boolean> {
  try { return (await read()).some(Boolean); } catch { return true; }
}
