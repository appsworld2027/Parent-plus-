import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { InvitedFlow } from '../v6/invited';
import { coachV6 } from '../ui/v6/flag';
import { peekCoachInvite, rememberInvitedBuild } from './inviteCapture';
import { forgetInviteOnSignOut } from './inviteSignOut';
import { inviteService, type InviteProfile } from './links';
import { Btn, ui } from './ui';

// FB16 S4b-UI (A5 #6, B1): the invited coach sees which academy and class, checks the details the owner proposed, then accepts or declines.
// Nothing about the academy is shown unless the invite is valid for this account; every failure reads the same.
type Client = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
type State = { kind: 'loading' } | { kind: 'bad'; note: string } | { kind: 'ready'; academy: string; cls: string | null; profile: InviteProfile | null; note: string } | { kind: 'joined'; academy: string } | { kind: 'declined' };
export function CoachInviteScreen(p: { token: string; client?: Client | null; onDone: () => void; onClose: () => void }) {
  const client = p.client === undefined ? supabase as unknown as Client | null : p.client;
  return coachV6() ? <HeldInvite {...p} client={client} /> : <EarlierInviteScreen {...p} client={client} />;
}
// Signing out takes the stored invite with it (review P267). The sign-in gate may still hold the token in memory, so it is closed here.
forgetInviteOnSignOut(supabase?.auth);
function HeldInvite({ token, client, onDone, onClose }: { token: string; client: Client | null; onDone: () => void; onClose: () => void }) {
  const [held] = useState(() => peekCoachInvite() === token);
  useEffect(() => { if (!held) onClose(); }, [held]); // eslint-disable-line react-hooks/exhaustive-deps -- once
  // V6 screens fill the phone; the sign-in frame around this one stays underneath.
  return held ? <Modal visible animationType="none" onRequestClose={onClose}><InvitedFlow token={token} client={client} onDone={() => { rememberInvitedBuild(); onDone(); }} onClose={onClose} /></Modal> : null;
}
function EarlierInviteScreen({ token, client = null, onDone, onClose }: { token: string; client?: Client | null; onDone: () => void; onClose: () => void }) {
  const [st, setSt] = useState<State>({ kind: 'loading' }), [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    let live = true; setSt({ kind: 'loading' });
    void inviteService.preview(client, token).then(r => { if (live) setSt(r.ok ? { kind: 'ready', academy: r.academyName, cls: r.className, profile: r.profile, note: '' } : { kind: 'bad', note: r.reason }); });
    return () => { live = false; };
  }, [client, token]);
  async function answer(accept: boolean) {
    if (st.kind !== 'ready' || busy || lock.current) return; lock.current = true; setBusy(true);
    try {
      if (accept) { const r = await inviteService.accept(client, token); setSt(r.ok ? { kind: 'joined', academy: r.academyName } : { ...st, note: r.reason }); }
      else { const r = await inviteService.decline(client, token); setSt(r.ok ? { kind: 'declined' } : { ...st, note: r.reason }); }
    } finally { lock.current = false; setBusy(false); }
  }
  return <View style={[ui.card, { margin: 16 }]}>
    {st.kind === 'loading' && <><ActivityIndicator accessibilityLabel="Checking your invite" color={c.sky} /><Text style={ui.small}>Checking your invite…</Text></>}
    {st.kind === 'bad' && <><Text accessibilityRole="alert" style={ui.err}>{st.note}</Text><Btn label="Close" soft onPress={onClose} /></>}
    {st.kind === 'ready' && <>
      <Text accessibilityRole="header" style={ui.title}>{st.academy} invited you to teach</Text>
      <Text style={ui.small}>{st.cls ? `Class: ${st.cls}` : 'No class yet. The academy can give you one later.'}</Text>
      <Text style={ui.small}>Joining lets {st.academy} see your name and your classes there. Your own teaching business profile and private classes stay yours.</Text>
      {st.profile && <View style={ui.row}><Text style={ui.bold}>Check these details</Text><Text style={ui.small}>The academy typed these for you. They stay private until you accept.</Text>
        <Text style={ui.small}>{st.profile.name}</Text>{!!st.profile.phone && <Text style={ui.small}>{st.profile.phone}</Text>}{!!st.profile.gender && <Text style={ui.small}>Gender: {st.profile.gender}</Text>}{!!st.profile.expertise?.length && <Text style={ui.small}>{st.profile.expertise.join(', ')}</Text>}</View>}
      {!!st.note && <Text accessibilityRole="alert" style={ui.err}>{st.note}</Text>}
      <Btn label="Accept and join" disabled={busy} onPress={() => { void answer(true); }} />
      <Btn label="Decline" soft disabled={busy} onPress={() => { void answer(false); }} />
    </>}
    {st.kind === 'joined' && <><Text accessibilityRole="header" style={ui.title}>You joined {st.academy}</Text><Text accessibilityLiveRegion="polite" style={ui.ok}>You can open it from your spaces at any time.</Text><Btn label="Continue" onPress={onDone} /></>}
    {st.kind === 'declined' && <><Text accessibilityRole="header" style={ui.title}>You declined</Text><Text accessibilityLiveRegion="polite" style={ui.small}>The academy is told the invite was not taken. Nothing was shared.</Text><Btn label="Close" soft onPress={onClose} /></>}
  </View>;
}
