import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { SignOutButton } from '../auth/SignOutButton';
import { AssistantAttendance } from './AssistantAttendance';
import { assistantAccess, type Access, type RpcLike } from './rules';

// A signed-in coach-module user with no academy: an active assistant sees the attendance-only screen; everyone else gets `fallback` (academy setup).
export function AssistantGate({ fallback, client = supabase as unknown as RpcLike | null, signOut = <SignOutButton /> }: { fallback: React.ReactNode; client?: RpcLike | null; signOut?: React.ReactNode }) {
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'none' } | { kind: 'error'; retry: number } | { kind: 'assistant'; access: Access }>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { let live = true; setState({ kind: 'loading' }); void assistantAccess(client).then(r => { if (live) setState(!r.ok ? { kind: 'error', retry: attempt } : r.access ? { kind: 'assistant', access: r.access } : { kind: 'none' }); }); return () => { live = false; }; }, [client, attempt]);
  if (state.kind === 'loading') return <View style={{ padding: 24 }}><ActivityIndicator accessibilityLabel="Checking your access" color={c.sky} /></View>;
  // A failed check must not drop a real assistant into academy setup, or show owner screens: offer a retry only.
  if (state.kind === 'error') return <View style={{ padding: 24, gap: 12 }}><Text accessibilityRole="alert" style={{ color: c.rose }}>Your access could not be checked. Nothing was changed.</Text><Text accessibilityRole="button" accessibilityLabel="Try again" onPress={() => setAttempt(a => a + 1)} style={{ color: c.white, fontWeight: '800' }}>Try again</Text>{signOut}</View>;
  if (state.kind === 'assistant') return <AssistantAttendance access={state.access} client={client} footer={signOut} />;
  return <>{fallback}</>;
}
