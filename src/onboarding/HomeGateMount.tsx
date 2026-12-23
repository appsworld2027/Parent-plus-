// ONB W3b (R15, S10): wraps the signed-in workspace. An own academy with no class and no student shows Step 3 (the Launchpad) instead of an empty
// Home, on every sign-in and on every device (the decision comes from the coach's own data, not from this device). Passing it opens Home.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { loadRoster } from '../roster/service';
import { loadCoachName } from '../roster/coachName';
import { deviceStorage } from '../deviceStorage';
import { SUBJECT_KEY, checkHomeGate, recallSubject, setOnboardingStep, type GateDeps } from './homeGate';
import { subjectLabel } from './launchpadModel';
import { Launchpad } from './Launchpad';
import { coachV6 } from '../ui/v6/flag';
import { WeekFlow } from '../v6/week';

export function liveGateDeps(academyId: string, role?: string): GateDeps {
  return {
    role,
    serverStep: async () => { if (!supabase) return null; const r = await supabase.rpc('coach_onboarding_get'); return r.error ? null : r.data; },
    rpcReady: async () => { if (!supabase) throw new Error('offline'); const r = await supabase.rpc('coach_home_ready'); return { data: r.data, error: r.error }; },
    roster: () => loadRoster(academyId),
  };
}
async function loadSubject(userId: string): Promise<string> {
  try { const r = await supabase!.from('coach_profile').select('expertise').eq('user_id', userId).maybeSingle(); return subjectLabel(((r.data as { expertise?: string[] } | null)?.expertise) ?? [], ''); } catch { return ''; }
}

export function HomeGateMount({ render }: { render: () => React.ReactNode }) {
  const auth = useAuth();
  const academy = auth.academy, userId = auth.session?.user.id;
  const key = `${academy?.id ?? ''}:${academy?.role ?? 'owner'}`;
  const [state, setState] = useState<{ key: string; view: 'open' | 'launchpad' } | null>(null);
  const [extra, setExtra] = useState({ subject: '', coach: '' });
  const passed = useRef<string | null>(null);
  const forgetSubject = () => { void deviceStorage.removeItem(SUBJECT_KEY).catch(() => undefined); }; // nothing of Step 1 stays on the device once the gate is passed
  useEffect(() => {
    if (!academy) return;
    if (passed.current === key) { setState({ key, view: 'open' }); return; }
    let live = true;
    void (async () => {
      const g = await checkHomeGate(liveGateDeps(academy.id, academy.role));
      if (!live) return;
      if (g.ready) { passed.current = key; forgetSubject(); if (g.source === 'rpc' || g.source === 'roster') void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'done'); setState({ key, view: 'open' }); return; }
      const [fromProfile, coach, remembered] = await Promise.all([userId ? loadSubject(userId) : '', loadCoachName().catch(() => ''), recallSubject(deviceStorage)]);
      const subject = fromProfile || remembered;
      if (!live) return;
      void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'launchpad');
      setExtra({ subject, coach }); setState({ key, view: 'launchpad' });
    })();
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!academy || state?.key !== key) return <SafeAreaView style={s.safe}><View style={s.center}><ActivityIndicator accessibilityLabel="Opening your dashboard" color={c.sky} size="large" /><Text style={s.text}>Opening your classes…</Text></View></SafeAreaView>;
  const home = () => { passed.current = key; forgetSubject(); void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'done'); setState({ key, view: 'open' }); };
  // V6 step 3 is "Tell us when you teach" (screens 05 to 08). Make it yours (09) is wired by the look lane; until then it goes to Today.
  if (state.view === 'launchpad' && coachV6()) return <WeekFlow academyId={academy.id} timezone={academy.timezone} onBack={home} onToday={home} onPersonalise={home} />;
  if (state.view === 'launchpad') return <Launchpad academyId={academy.id} academyName={academy.name} timezone={academy.timezone} subject={extra.subject} coachName={extra.coach}
    onDone={() => { passed.current = key; forgetSubject(); void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'done'); setState({ key, view: 'open' }); }} />;
  return <>{render()}</>;
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: c.background }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }, text: { color: c.muted, fontSize: 13 } });
