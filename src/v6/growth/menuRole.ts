// The coach's kind, worked out from the signed-in membership, never asked (V6-R-36).
import type { MenuRole } from '../../ui/menuRows';
export const ROLE_WORDS = { Owner: 'menu.independent-coach', Admin: 'menu.academy-administrator', Coach: 'menu.invited-coach' } as const satisfies Record<MenuRole, string>;
