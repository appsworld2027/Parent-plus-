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
import { SUBJECT_KEY, recallSubject, setOnboardingStep, type GateDeps } from './homeGate';
import { askHomeGate } from './homeGateOnce';
import { later } from '../start/Later';
import { HOME, SET_UP } from '../start/parts';
import { appRole } from '../auth/role';
import { coachV6 } from '../ui/v6/flag';
import { CoachArriving } from '../start/Arriving';
import { Opening } from '../v6/more/Opening';

export function liveGateDeps(academyId: string, role?: string): GateDeps {
  return {
    role,
    serverStep: async () => { if (!supabase) return null; const r = await supabase.rpc('coach_onboarding_get'); return r.error ? null : r.data; },
    rpcReady: async () => { if (!supabase) throw new Error('offline'); const r = await supabase.rpc('coach_home_ready'); return { data: r.data, error: r.error }; },
    roster: () => loadRoster(academyId),
  };
}
async function loadSubject(userId: string): Promise<string> {
  try { const r = await supabase!.from('coach_profile').select('expertise').eq('user_id', userId).maybeSingle(); return (await import('./launchpadModel')).subjectLabel(((r.data as { expertise?: string[] } | null)?.expertise) ?? [], ''); } catch { return ''; }
}

// Only before V6: with V6 the shell opens step 3 itself.
const Launchpad = later(SET_UP, m => m.Launchpad, ({ retry }) => <CoachArriving academy={null} retry={retry} />);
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
    // Home's facts, asked meanwhile: the coach and the academy are known here. Home takes them if it is what opens (v6/today/ahead.ts).
    if (coachV6() && userId) void HOME.load().then(m => { if (live && passed.current !== key) m.askAhead({ academyId: academy.id, userId, timezone: academy.timezone, asks: appRole(academy) === 'Owner' }); }).catch(() => undefined);
    void (async () => {
      const g = await askHomeGate(userId ?? '', academy.id, liveGateDeps(academy.id, academy.role));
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
  if ((!academy || state?.key !== key) && coachV6()) return <Opening inside timeZone={academy?.timezone} />;
  if (!academy || state?.key !== key) return <SafeAreaView style={s.safe}><View style={s.center}><ActivityIndicator accessibilityLabel="Opening your dashboard" color={c.sky} size="large" /><Text style={s.text}>Opening your classes…</Text></View></SafeAreaView>;
  // V6: step 3 is "Tell us when you teach", which the V6 shell opens (src/v6/week `start`).
  if (state.view === 'launchpad' && coachV6()) return <>{render()}</>;
  if (state.view === 'launchpad') return <Launchpad academyId={academy.id} academyName={academy.name} timezone={academy.timezone} subject={extra.subject} coachName={extra.coach}
    onDone={() => { passed.current = key; forgetSubject(); void setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'done'); setState({ key, view: 'open' }); }} />;
  return <>{render()}</>;
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: c.background }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }, text: { color: c.muted, fontSize: 13 } });
