// 16.10: the owner manages identity assets; a staff coach sees the teaching studio only. Admin keeps its V4 page-publish right
// (src/staff/roles.ts class_page_publish), D-V4P-L10-01. Unknown or missing role fails closed. The database still enforces
// who may publish; this only decides what the studio shows.
import type { Entitlements, ShareRole } from './types';

const MANAGERS: readonly string[] = ['owner', 'admin'];
const STAFF: readonly string[] = ['coach', 'assistant'];
export function sharingEntitlements(role: ShareRole | null | undefined): Entitlements {
  if (role && MANAGERS.includes(role)) return { identityAssets: true, teachingStudio: true };
  if (role && STAFF.includes(role)) return { identityAssets: false, teachingStudio: true };
  return { identityAssets: false, teachingStudio: false };
}
