// What the shell should open first for an invited coach: their invitation, or "Building your space" right after their last screen.
import { peekCoachInvite, takeInvitedBuild } from '../../spaces/inviteCapture';
export const invitedStart = (): 'a_invite' | 'build' | null => peekCoachInvite() ? 'a_invite' : takeInvitedBuild() ? 'build' : null;
