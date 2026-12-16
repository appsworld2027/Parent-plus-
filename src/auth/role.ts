import { menuRowsFor, newInV3For, type MenuKey, type MenuRole } from '../ui/menuRows';
import { navTabsFor, type NavTab } from '../ui/CoachBottomNav';

// Shell role from the signed-in membership. Anything missing or unknown becomes the least-privileged role: a wrong
// value can hide a screen from an owner but can never show an owner screen to someone else.
export function appRole(academy: { role?: unknown } | null | undefined): MenuRole {
  if (!academy) return 'Owner'; // no workspace loaded: every screen is an empty shell, so there is nothing to protect
  switch (academy?.role) { case 'owner': return 'Owner'; case 'admin': return 'Admin'; case 'coach': return 'Coach'; default: return 'Coach'; }
}
export const canOpenTab = (role: MenuRole, tab: NavTab): boolean => navTabsFor(role).includes(tab);
// FB16-B3 (founder 16 Dec 2026): the Listing screen now hosts My Class Page, so opening it follows the My Class Page permission.
export const canOpenMenuKey = (role: MenuRole, key: MenuKey): boolean => { const k = key === 'listing' ? 'classpage' : key; return [...menuRowsFor(role), ...newInV3For(role)].some(r => r.key === k); };
