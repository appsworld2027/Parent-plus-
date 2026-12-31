// The test report of a class on the phone, and its export through the phone's own share sheet.
import React, { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import type { Report as Made } from '../core/types.ts';
import { exportText, rows } from '../report/index.ts';
import type { Desk } from './desk.ts';
import { Button, Card, H, P, s, Say, Text } from './kit.tsx';

export type Give = (text: string) => Promise<void>;
const share: Give = async text => { await Share.share({ message: text, title: 'Class listener, test report' }); };
export function Report({ id, desk, give = share }: { id: string; desk: Desk; give?: Give }) {
  const [made, set] = useState<Made | null>(null), [failed, fail] = useState(false), [unsent, setUnsent] = useState(false), [turn, again] = useState(0);
  useEffect(() => { let live = true; fail(false); desk.report(id).then(r => { if (live) set(r); }, () => { if (live) fail(true); }); return () => { live = false; }; }, [id, desk, turn]);
  if (failed) return <><Say tone="bad">The report could not be made.</Say><Button label="Try again" onPress={() => again(n => n + 1)} /></>;
  if (!made) return <P>Making the report…</P>;
  return <>
    <Card label="Figures">{rows(made).map(r => <View key={r.label} accessible aria-label={`${r.label}: ${r.value}`} style={[s.row, { justifyContent: 'space-between', gap: 4, columnGap: 16 }]}><Text style={s.small}>{r.label}</Text><Text style={[s.text, s.bold, { flexShrink: 1 }]}>{r.value}</Text></View>)}</Card>
    <P small>A figure that this phone does not give is left out.</P>
    <H>Export</H><P>The export holds these figures only: no sound, no words of the class, no names of children, and not what you typed as missing.</P>
    <Button label="Export the report" kind="main" onPress={() => { setUnsent(false); give(exportText(made)).catch(() => setUnsent(true)); }} />
    <Say tone="bad">{unsent ? 'The report could not be shared.' : null}</Say>
  </>;
}
