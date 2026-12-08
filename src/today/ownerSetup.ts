import { useAuth } from '../auth/AuthProvider';
import { appRole } from '../auth/role';

// QA-PC-003 (PROVISIONAL): owner setup actions on Today ("Start with one class", "Set up your first teaching batch") are hidden
// from Coach-role staff working in someone else's academy. Owner and Admin keep them (Admin may manage batches, as in the menu).
// This only tidies the screen; what staff may create is still enforced by the server.
export const showsOwnerSetup = (role: unknown): boolean => appRole({ role }) !== 'Coach';
export function useShowsOwnerSetup(): boolean {
  let academy: { role?: unknown } | null | undefined;
  try { academy = useAuth().academy; } catch { return true; } // no auth provider (isolated screen tests): nothing to hide from
  return !academy || showsOwnerSetup(academy.role);
}
