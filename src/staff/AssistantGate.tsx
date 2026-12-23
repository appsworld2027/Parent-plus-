import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { SignOutButton } from '../auth/SignOutButton';
import { coachV6 } from '../ui/v6/flag';
import { useLook } from '../ui/v6/look';
import { AccessFailed, CheckingAccess, InviteNote, SignOut } from '../v6/extra/Access';
import { AssistantAttendance } from './AssistantAttendance';
import { assistantAccess, redeemInvite, type Access, type RpcLike } from './rules';
import { takeInvite } from './inviteLink';

// A signed-in coach-module user with no academy: an active assistant sees the attendance-only screen; everyone else gets `fallback` (academy setup).
export function AssistantGate({ fallback, client = supabase as unknown as RpcLike | null, signOut = coachV6() ? <SignOut /> : <SignOutButton />, takeToken = takeInvite }: { fallback: React.ReactNode; client?: RpcLike | null; signOut?: React.ReactNode; takeToken?: () => string | null }) {
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'none'; note?: string } | { kind: 'error'; retry: number } | { kind: 'assistant'; access: Access }>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0), { t } = useLook();
  // One redeem per mount: the token is taken once and the same promise is reused if React re-runs the effect.
  const redeem = useRef<Promise<string | undefined> | null>(null);
  useEffect(() => {
    let live = true; setState({ kind: 'loading' });
    void (async () => {
      // An invite carried through sign-in is used once, here; the token is forgotten whether it works or not.
      if (redeem.current === null) { const token = takeToken(); redeem.current = token ? redeemInvite(client, token, t).then(j => (j.ok ? undefined : j.reason)) : Promise.resolve(undefined); }
      const note = attempt === 0 ? await redeem.current : undefined;
      const r = await assistantAccess(client);
      if (live) setState(!r.ok ? { kind: 'error', retry: attempt } : r.access ? { kind: 'assistant', access: r.access } : { kind: 'none', note });
    })();
    return () => { live = false; };
  }, [client, attempt]); // eslint-disable-line react-hooks/exhaustive-deps -- takeToken is stable by contract
  const v6 = coachV6(); // looks only (V6-XSC-09)
  if (state.kind === 'loading') return v6 ? <CheckingAccess /> : <View style={{ padding: 24 }}><ActivityIndicator accessibilityLabel="Checking your access" color={c.sky} /></View>;
  // A failed check must not drop a real assistant into academy setup, or show owner screens: offer a retry only.
  if (state.kind === 'error') return v6 ? <AccessFailed onRetry={() => setAttempt(a => a + 1)} signOut={signOut} /> : <View style={{ padding: 24, gap: 12 }}><Text accessibilityRole="alert" style={{ color: c.rose }}>Your access could not be checked. Nothing was changed.</Text><Text accessibilityRole="button" accessibilityLabel="Try again" onPress={() => setAttempt(a => a + 1)} style={{ color: c.white, fontWeight: '800' }}>Try again</Text>{signOut}</View>;
  if (state.kind === 'assistant') return <AssistantAttendance access={state.access} client={client} footer={signOut} />;
  if (v6 && state.note) return <InviteNote note={state.note}>{fallback}</InviteNote>;
  return <>{state.note ? <View style={{ padding: 18 }}><Text accessibilityRole="alert" style={{ color: c.rose }}>{state.note}</Text></View> : null}{fallback}</>;
}
