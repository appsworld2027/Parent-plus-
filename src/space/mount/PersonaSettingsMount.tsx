// L13 mount 1: "Your personal style" (V4+ prototype identity card → route 'settings', "Make it yours") inside the coach's
// Settings and account page. Both pieces render nothing unless the shared personalisedSpace flag is on (fail closed).
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import type { NameContext, PersonaClient, PersonaInput } from '../../persona';
import { PersonaSettings } from '../PersonaSettings';
import { useSpaceFlag } from './SpaceFlag';

export const PERSONAL_STYLE_TITLE = 'Your personal style';
export const PERSONAL_STYLE_SUBTITLE = 'Avatar, theme, language and teaching style';

export function PersonaSettingsEntry({ onOpen }: { onOpen: () => void }) {
  const flag = useSpaceFlag();
  if (!flag.ready || !flag.enabled) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={PERSONAL_STYLE_TITLE} onPress={onOpen} style={({ pressed }) => [s.row, pressed && { opacity: 0.75 }]}>
    <View style={s.grow}>
      <Text style={s.title}>{PERSONAL_STYLE_TITLE}</Text>
      <Text style={s.sub}>{PERSONAL_STYLE_SUBTITLE}</Text>
    </View>
    <Text style={s.chev}>›</Text>
  </Pressable>;
}

type Batch = PersonaInput['batches'][number];
// QA #477: the display-name check needs the learners and the coach's provider profile name. PersonaSettingsGate loads them
// first: nothing renders while loading, a failure shows an error and never opens the screen (fail closed), so no caller can
// pass a stand-in roster (e.g. an empty Today list on load or after an academy switch).
export function PersonaSettingsGate({ loadNames, children }: { loadNames: () => Promise<NameContext | null>; children: (names: NameContext) => React.ReactNode }) {
  const [names, setNames] = useState<NameContext | 'error' | null>(null);
  useEffect(() => {
    let live = true;
    loadNames().then(n => { if (live) setNames(n && Array.isArray(n.roster) ? n : 'error'); }, () => { if (live) setNames('error'); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (names === 'error') return <Text accessibilityRole="alert" style={s.sub}>Could not load your learners. Try again.</Text>;
  return names ? <>{children(names)}</> : null;
}

export function PersonaSettingsHost({ client, userId, coachName, role, loadBatches, loadNames, onBack }: {
  client: PersonaClient; userId: string; coachName: string; role: NonNullable<PersonaInput['role']>;
  loadBatches: () => Promise<Batch[]>; loadNames: () => Promise<NameContext | null>; onBack: () => void;
}) {
  const flag = useSpaceFlag();
  const [batches, setBatches] = useState<Batch[] | null>(null);
  useEffect(() => {
    if (!flag.enabled) return;
    let live = true;
    loadBatches().then(b => { if (live) setBatches(b); }, () => { if (live) setBatches([]); });
    return () => { live = false; };
  }, [flag.enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!flag.ready || !flag.enabled || !batches) return null;
  return <PersonaSettingsGate loadNames={loadNames}>{names =>
    <PersonaSettings client={client} userId={userId} base={{ profileName: coachName, batches, role }} names={names} onBack={onBack} />}</PersonaSettingsGate>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.raised },
  grow: { flex: 1, gap: 2 },
  title: { color: c.white, fontSize: 13.5, fontWeight: '700' },
  sub: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  chev: { color: c.muted, fontSize: 20, fontWeight: '700' },
});
