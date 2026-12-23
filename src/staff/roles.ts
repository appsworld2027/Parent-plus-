// V6 staff roles (lane L6; S-40, AGENTS C9). One capability matrix, mirrored by coach_private.role_capabilities in
// supabase/candidates/202612051510_staff_roles_matrix.sql (a test compares the two). PROVISIONAL decision D-roles (5 Dec 2026): see ACCEPTANCE.
import { shipped, type Words } from '../library';
export const ROLES = ['owner', 'admin', 'coach', 'assistant'] as const;
export type Role = (typeof ROLES)[number];
export const CAPABILITIES = ['attendance_first', 'attendance_correct', 'roster_view', 'roster_edit', 'fees_view', 'fees_edit', 'message_parents', 'trials_manage', 'class_page_publish', 'profile_edit', 'staff_assistants', 'staff_admins_coaches', 'export_data', 'transfer_ownership'] as const;
export type Capability = (typeof CAPABILITIES)[number];
const A: Capability[] = ['attendance_first', 'attendance_correct', 'roster_view', 'roster_edit', 'fees_view', 'fees_edit', 'message_parents', 'trials_manage', 'class_page_publish', 'profile_edit', 'staff_assistants', 'export_data'];
export const MATRIX: Record<Role, readonly Capability[]> = {
  owner: CAPABILITIES,
  admin: A, // everything except changing admins/coaches, ownership and (no row) nothing else
  coach: ['attendance_first', 'attendance_correct', 'roster_view', 'message_parents', 'trials_manage'], // own batches only; no fees, profile, staff
  assistant: ['attendance_first'], // first-time attendance for assigned batches only
};
export const can = (role: Role | null | undefined, cap: Capability): boolean => !!role && (MATRIX[role] as readonly string[]).includes(cap);
/** The owner's staff list holds admins and coaches; the other two are only named in the earlier app. */
export const roleLabel = (r: Role, t: Words = shipped) => ({ owner: 'Owner', admin: t('staff.admin'), coach: t('staff.coach'), assistant: 'Assistant' })[r];
/** D-04 (founder, 5 Dec 2026): only the owner manages staff. An admin sees the staff list read-only. */
export const canGrant = (actor: Role | null | undefined, target: Role): boolean => actor === 'owner' && target !== 'owner';
/** Batches a role may act on: owner and admin all, coach and assistant only the batches assigned to them. */
export const sees = (role: Role, assigned: string[], batch: string): boolean => role === 'owner' || role === 'admin' || assigned.includes(batch);
