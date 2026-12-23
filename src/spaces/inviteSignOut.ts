// A shared phone (review P267): an invite made without an e-mail works for whoever signs in next, so signing out takes it away.
import { forgetCoachInvite, takeInvitedBuild } from './inviteCapture';

type AuthEvents = { onAuthStateChange?: (fn: (event: string) => void) => unknown };
export function forgetInviteOnSignOut(auth: AuthEvents | null | undefined): void {
  auth?.onAuthStateChange?.(event => { if (event !== 'SIGNED_OUT') return; forgetCoachInvite(); takeInvitedBuild(); });
}
