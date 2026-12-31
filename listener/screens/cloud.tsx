// The one place that asks who is signed in. Nothing here runs by itself: the cloud is asked only after a tap.
import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import type { Ability, AiId, Gate } from '../core/types.ts';
import { say as gateSays } from '../gate/words.ts';
import { AI_IDS, AI_STAYS, AIS, failure, isCloud } from '../report/words.ts';
import { AI_OFF } from '../summary/switch';
import { Button, Card, Choice, Choices, Field, H, P, s, Say } from './kit.tsx';

/** `not-out`: signing out failed, so the sign-in is still on this phone. Nothing of the cloud is open, and signing out can be tried again. */
export type Cloud = { state: 'unasked' | 'asking' | 'sign-in' | 'in' | 'not-out'; ais: Ability<AiId>[]; say: string | null; ask(): Promise<void>; signIn(email: string, password: string): Promise<void>; signOut(): Promise<void> };
const NOT_OUT = { state: 'not-out' as const, ais: [], say: gateSays('NOT_SIGNED_OUT') };
export function useCloud(gate: Gate): Cloud {
  const [at, set] = useState<Pick<Cloud, 'state' | 'ais' | 'say'>>({ state: 'unasked', ais: [], say: null });
  const ask = useCallback(async (first = true) => {
    set({ state: 'asking', ais: [], say: null }); const r = await gate.cloud().catch(() => ({ ok: false as const, code: 'OFFLINE' }));
    if (!('ok' in r)) set({ state: 'in', ais: r.ais, say: null }); else if (r.code === 'SIGN_IN' || r.code === 'NOT_ADMIN') set({ state: 'sign-in', ais: [], say: first && r.code === 'SIGN_IN' ? null : failure(r.code) }); else set({ state: 'unasked', ais: [], say: failure(r.code) });
  }, [gate]);
  return useMemo(() => ({
    ...at, ask: () => ask(),
    async signIn(email, password) {
      set({ state: 'asking', ais: [], say: null }); const r = await gate.signIn(email.trim(), password).catch(() => ({ ok: false as const, code: 'OFFLINE' }));
      if (r.ok && r.admin) return ask(false);
      if (r.ok ? !await gate.signOut().then(() => true, () => false) : r.code === 'NOT_SIGNED_OUT') return set(NOT_OUT);
      set({ state: 'sign-in', ais: [], say: r.ok ? failure('NOT_ADMIN') : r.code === 'SIGN_IN' ? 'The e-mail address or the password is not right.' : failure(r.code) });
    },
    async signOut() { const out = await gate.signOut().then(() => true, () => false); set(out ? { state: 'unasked', ais: [], say: null } : NOT_OUT); },
  }), [at, ask, gate]);
}

export function SignIn({ cloud, why, about = 'Everything on the phone works without it.' }: { cloud: Cloud; why: string; about?: string }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  if (cloud.state === 'in') return <View style={s.row}><P small>You are signed in.</P><Button label="Sign out" onPress={() => void cloud.signOut()} /></View>;
  if (cloud.state === 'not-out') return <View style={s.stack}><Say tone="bad">{cloud.say}</Say><Button label="Sign out" onPress={() => void cloud.signOut()} /></View>;
  if (cloud.state === 'sign-in') return <Card label="Sign in"><H>Sign in</H><P small>The same Admin sign-in as the Voice lab. {about}</P><Say tone="bad">{cloud.say}</Say>
    <Field label="E-mail address" value={email} onChange={setEmail} email /><Field label="Password" value={password} onChange={setPassword} secret />
    <Button label="Sign in" kind="main" off={!email.trim() || !password} onPress={() => { setPassword(''); void cloud.signIn(email, password); }} /></Card>;
  return <View style={s.stack}><Say tone="warn">{cloud.say}</Say><Button label={cloud.state === 'asking' ? 'Asking the cloud…' : why} off={cloud.state === 'asking'} onPress={() => void cloud.ask()} /></View>;
}

const NOT_YET: Ability<AiId> = { id: 'phone-ai', ready: false, why: 'Not built yet.', runsAs: null, stays: 'phone', cost: 'free', languages: [] };
/** The AIs that can write a summary now, each with the reason when it cannot. While the switch of the summary is off, none but the rules. */
export function aisOf(cloud: Cloud, phoneAi?: Ability<AiId>): Ability<AiId>[] {
  return AI_IDS.map(id => id === 'rules' ? { id, ready: true, why: null, runsAs: null, stays: 'phone', cost: 'free', languages: [] } : AI_OFF !== null ? { id, ready: false, why: AI_OFF, runsAs: null, stays: isCloud(id) ? 'leaves' : 'phone', cost: 'free', languages: [] } : id === 'phone-ai' ? phoneAi ?? NOT_YET
    : cloud.ais.find(a => a.id === id) ?? { id, ready: false, why: cloud.state === 'in' ? 'The cloud does not offer it now.' : cloud.state === 'not-out' ? 'Sign out again first.' : 'It works in the cloud. Tap “Use a cloud AI” first.', runsAs: null, stays: 'leaves', cost: 'free', languages: [] });
}
export function AiChoice({ label, ais, value, onChange, cloud }: { label: string; ais: Ability<AiId>[]; value: AiId | null; onChange: (ai: AiId) => void; cloud: Cloud }) {
  return <View style={s.stack}>{AI_OFF === null && <Card tone="warn" label="Before you choose a cloud AI"><P>With a cloud AI, picked words of the class leave this phone as text, with the listed names hidden: “Child A” stands in their place. With them go the class name, the plan, the skills and the language. A class name, a skill or a part of the plan with a listed name or an unknown word in it is not sent.</P><P>In our test classes that was about one sentence in twelve, at most 90 in a class. A moment where something may be wrong stays here, but the app can miss one, and then those words may go too. A first success may go, like other words of the class.</P>
    <P>They go through our server to that AI as soon as the class has ended, or when you next open it, without asking you again. If no words were heard at first, they go after you tap “Write the words from the recording”. For a summary you ask for later, they go when you tap.</P><P>Sound never leaves, except a piece you send in Compare.</P><P>For this test only: invented names and adults only. With “Fixed rules, no AI” nothing leaves.</P></Card>}
    <Choices label={label}>{ais.map(a => <Choice key={a.id} name={AIS[a.id]} on={value === a.id} off={!a.ready} onPress={() => onChange(a.id)} lines={[a.ready ? null : a.why ?? 'It cannot run now.', a.id !== 'rules' && a.cost === 'free' ? 'Experiment' : null, `${AI_STAYS[a.stays]}${/\.$/.test(AI_STAYS[a.stays]) ? '' : '.'} ${a.cost === 'free' ? 'Free' : 'Paid'}`]} />)}</Choices>
    {AI_OFF === null && ais.some(a => isCloud(a.id)) && <SignIn cloud={cloud} why="Use a cloud AI" />}</View>;
}
