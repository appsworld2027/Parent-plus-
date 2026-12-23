// The invited screens when the shell opens them by route. The flow itself decides which one from what the server has saved.
import React from 'react';
import { supabase } from '../../auth/client';
import { forgetCoachInvite, peekCoachInvite, rememberInvitedBuild } from '../../spaces/inviteCapture';
import { useShell } from '../shell/context';
import { InvitedFlow } from './InvitedFlow';
import type { RpcLike } from './service';

export function ShellScreen() {
  const shell = useShell(), token = peekCoachInvite() ?? '';
  const leave = () => { forgetCoachInvite(); shell.tab('today'); };
  return <InvitedFlow token={token} client={supabase as unknown as RpcLike | null} toast={false} onClose={leave} onDone={() => { forgetCoachInvite(); rememberInvitedBuild(); shell.replace('build'); }} />;
}
